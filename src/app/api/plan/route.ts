/**
 * POST /api/plan
 * Validates the event input, then streams the trio's progress as NDJSON
 * (one TrioEvent per line) so the UI can show each agent working live.
 */
import { NextResponse } from "next/server";
import { EventInputSchema, type EventInput, type TrioEvent, type TrioResult } from "@/lib/types";
import { daysUntil } from "@/lib/validators";
import { createGeminiAgents, createOfflineAgents } from "@/lib/agents/agents";
import { buildLlm } from "@/lib/agents/providers";
import { runTrio } from "@/lib/agents/orchestrator";
import { TtlCache, cacheKey } from "@/lib/cache";
import { RateLimiter, clientKey } from "@/lib/rateLimit";
import { isSameOrigin, readJsonBody } from "@/lib/http";
import { CONFIG } from "@/lib/config";
import { logError } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const cache = new TtlCache<TrioResult>(CONFIG.cache.entries, CONFIG.cache.ttlMs);
const limiter = new RateLimiter(CONFIG.rateLimit.requests, CONFIG.rateLimit.windowMs);
const llm = buildLlm();

type Emit = (event: TrioEvent) => void;

function jsonError(status: number, message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

function note(emit: Emit, message: string): void {
  emit({ type: "log", agent: "mastermind", message });
}

/** Runs the Gemini trio, falling back to the offline planner if every provider fails. */
async function plan(input: EventInput, emit: Emit): Promise<TrioResult> {
  if (!llm) {
    note(emit, "No Gemini provider configured; running the offline planner.");
    return runTrio(input, createOfflineAgents(), emit);
  }
  try {
    return await runTrio(input, createGeminiAgents(llm), emit);
  } catch (error) {
    logError("Gemini run failed", error);
    note(emit, "Gemini is unavailable right now; switching to the offline planner.");
    return runTrio(input, createOfflineAgents(), emit);
  }
}

/** Streams progress events; serves a recent identical Gemini plan from cache. */
function planStream(input: EventInput): ReadableStream<Uint8Array> {
  const key = cacheKey(input);
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit: Emit = (event) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        const cached = cache.get(key);
        if (cached) {
          note(emit, "Same request planned recently; reusing the checked plan.");
          emit({ type: "result", result: cached });
          return;
        }
        const result = await plan(input, emit);
        // Only cache real Gemini plans, so a temporary outage is not remembered.
        if (result.mode === "gemini") cache.set(key, result);
      } catch (error) {
        logError("Planning stream failed", error);
        emit({ type: "error", message: "Something went wrong while planning. Please try again." });
      } finally {
        controller.close();
      }
    },
  });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-site requests are not allowed.");
  if (!limiter.check(clientKey(request.headers))) {
    return jsonError(429, "Too many plans requested. Please wait a minute and try again.");
  }

  const read = await readJsonBody(request, CONFIG.maxBodyBytes);
  if (!read.ok) return jsonError(read.status, read.message);

  const parsed = EventInputSchema.safeParse(read.body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    return jsonError(400, "Please check the event details.", details);
  }
  if (daysUntil(parsed.data.date) < 0) {
    return jsonError(400, "Please check the event details.", [
      { field: "date", message: "Event date must be today or later" },
    ]);
  }

  return new Response(planStream(parsed.data), {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
