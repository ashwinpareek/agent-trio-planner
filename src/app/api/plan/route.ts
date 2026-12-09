/**
 * POST /api/plan
 * Validates the event input, then streams the trio's progress as NDJSON
 * (one TrioEvent per line) so the UI can show each agent working live.
 */
import { NextResponse } from "next/server";
import { EventInputSchema, type EventInput, type TrioEvent, type TrioResult } from "@/lib/types";
import { daysUntil } from "@/lib/validators";
import { createGeminiAgents, createOfflineAgents } from "@/lib/agents/agents";
import { createGeminiClient } from "@/lib/agents/gemini";
import { runTrio } from "@/lib/agents/orchestrator";
import { TtlCache, cacheKey } from "@/lib/cache";
import { RateLimiter, clientKey } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_BODY_BYTES = 8_192;
const cache = new TtlCache<TrioResult>(100, 10 * 60_000);
const limiter = new RateLimiter(6, 60_000);

function jsonError(status: number, message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

export async function POST(request: Request) {
  if (!limiter.check(clientKey(request.headers))) {
    return jsonError(429, "Too many plans requested. Please wait a minute and try again.");
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return jsonError(413, "Request is too large.");

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError(400, "Request body must be valid JSON.");
  }

  const parsed = EventInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Please check the event details.", parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })));
  }
  const input: EventInput = parsed.data;
  if (daysUntil(input.date) < 0) {
    return jsonError(400, "Please check the event details.", [{ field: "date", message: "Event date must be today or later" }]);
  }

  const key = cacheKey(input as unknown as Record<string, unknown>);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: TrioEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        const cached = cache.get(key);
        if (cached) {
          emit({ type: "log", agent: "mastermind", message: "Same request planned recently; reusing the checked plan." });
          emit({ type: "result", result: cached });
          return;
        }

        const apiKey = process.env.GEMINI_API_KEY;
        let result: TrioResult;
        if (apiKey) {
          try {
            const llm = createGeminiClient(apiKey, process.env.GEMINI_MODEL || undefined);
            result = await runTrio(input, createGeminiAgents(llm), emit);
          } catch (error) {
            // Server log only; never sent to the client.
            console.error("[trio] Gemini run failed:", error instanceof Error ? error.message.slice(0, 500) : "unknown");
            emit({ type: "log", agent: "mastermind", message: "Gemini is unavailable right now; switching to the offline planner." });
            result = await runTrio(input, createOfflineAgents(), emit);
          }
        } else {
          emit({ type: "log", agent: "mastermind", message: "No Gemini key configured; running the offline planner." });
          result = await runTrio(input, createOfflineAgents(), emit);
        }
        cache.set(key, result);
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
