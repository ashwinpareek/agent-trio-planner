/**
 * POST /api/plan
 * Validates the event input, then streams the trio's progress as NDJSON
 * (one TrioEvent per line) so the UI can show each agent working live.
 */
import { NextResponse } from "next/server";
import { EventInputSchema, type EventInput, type TrioEvent, type TrioResult } from "@/lib/types";
import { daysUntil } from "@/lib/validators";
import { createGeminiAgents, createOfflineAgents } from "@/lib/agents/agents";
import { DEFAULT_MODEL, createGeminiClient, type LlmClient } from "@/lib/agents/gemini";
import { createFailoverClient, createGatewayClient } from "@/lib/agents/gateway";
import { getVercelOidcToken } from "@vercel/oidc";
import { runTrio } from "@/lib/agents/orchestrator";
import { TtlCache, cacheKey } from "@/lib/cache";
import { RateLimiter, clientKey } from "@/lib/rateLimit";
import { CONFIG } from "@/lib/config";
import { logError } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_BODY_BYTES = CONFIG.maxBodyBytes;
const cache = new TtlCache<TrioResult>(CONFIG.cache.entries, CONFIG.cache.ttlMs);
const limiter = new RateLimiter(CONFIG.rateLimit.requests, CONFIG.rateLimit.windowMs);

/**
 * Gemini providers in priority order: direct Gemini API key, then Gemini via
 * Vercel AI Gateway (OIDC auth, only when running on Vercel). Built once per instance.
 */
function buildLlm(): LlmClient | null {
  const keys = (process.env.GEMINI_API_KEY ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const models = (process.env.GEMINI_MODEL || DEFAULT_MODEL)
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  // Every key × model pair is its own provider: free-tier quotas are per project and per model,
  // so when one hits its limit (HTTP 429) the next one takes over.
  const clients: LlmClient[] = keys.flatMap((key) => models.map((model) => createGeminiClient(key, model)));
  if (process.env.VERCEL) clients.push(createGatewayClient(() => getVercelOidcToken()));
  if (clients.length === 0) return null;
  return createFailoverClient(
    clients,
    (index, error) => logError(`LLM provider ${index} failed`, error),
    CONFIG.providerCooldownMs,
  );
}
const llm = buildLlm();

function jsonError(status: number, message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

export async function POST(request: Request) {
  if (!limiter.check(clientKey(request.headers))) {
    return jsonError(429, "Too many plans requested. Please wait a minute and try again.");
  }

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES)
    return jsonError(413, "Request is too large.");
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return jsonError(413, "Request is too large.");

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError(400, "Request body must be valid JSON.");
  }

  const parsed = EventInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "Please check the event details.",
      parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
    );
  }
  const input: EventInput = parsed.data;
  if (daysUntil(input.date) < 0) {
    return jsonError(400, "Please check the event details.", [
      { field: "date", message: "Event date must be today or later" },
    ]);
  }

  const key = cacheKey(input);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: TrioEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        const cached = cache.get(key);
        if (cached) {
          emit({
            type: "log",
            agent: "mastermind",
            message: "Same request planned recently; reusing the checked plan.",
          });
          emit({ type: "result", result: cached });
          return;
        }

        let result: TrioResult;
        if (llm) {
          try {
            result = await runTrio(input, createGeminiAgents(llm), emit);
          } catch (error) {
            logError("Gemini run failed", error);
            emit({
              type: "log",
              agent: "mastermind",
              message: "Gemini is unavailable right now; switching to the offline planner.",
            });
            result = await runTrio(input, createOfflineAgents(), emit);
          }
        } else {
          emit({
            type: "log",
            agent: "mastermind",
            message: "No Gemini provider configured; running the offline planner.",
          });
          result = await runTrio(input, createOfflineAgents(), emit);
        }
        // Only cache real Gemini plans, so a temporary outage is not remembered for 10 minutes.
        if (result.mode === "gemini") cache.set(key, result);
      } catch {
        emit({ type: "error", message: "Something went wrong while planning. Please try again." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
