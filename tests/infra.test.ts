import { describe, expect, it } from "vitest";
import { TtlCache, cacheKey } from "@/lib/cache";
import { RateLimiter, clientKey } from "@/lib/rateLimit";
import { createNdjsonParser } from "@/lib/stream";
import { formatDate, inr, leadBucket, percent } from "@/lib/format";
import { extractJson } from "@/lib/agents/gemini";

describe("TtlCache", () => {
  it("returns values until they expire", () => {
    const cache = new TtlCache<number>(10, 1000);
    cache.set("a", 1, 0);
    expect(cache.get("a", 500)).toBe(1);
    expect(cache.get("a", 1500)).toBeUndefined();
  });
  it("evicts the least recently used entry", () => {
    const cache = new TtlCache<number>(2, 10_000);
    cache.set("a", 1, 0);
    cache.set("b", 2, 0);
    cache.get("a", 1);
    cache.set("c", 3, 2);
    expect(cache.get("b", 3)).toBeUndefined();
    expect(cache.get("a", 3)).toBe(1);
    expect(cache.size).toBe(2);
  });
  it("builds order-independent keys", () => {
    expect(cacheKey({ a: 1, b: 2 })).toBe(cacheKey({ b: 2, a: 1 }));
  });
});

describe("RateLimiter", () => {
  it("blocks after the limit and resets after the window", () => {
    const rl = new RateLimiter(2, 1000);
    expect(rl.check("ip", 0)).toBe(true);
    expect(rl.check("ip", 1)).toBe(true);
    expect(rl.check("ip", 2)).toBe(false);
    expect(rl.check("other", 2)).toBe(true);
    expect(rl.check("ip", 1001)).toBe(true);
  });
  it("reads the client ip from forwarding headers", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("1.2.3.4");
    expect(clientKey(new Headers())).toBe("anonymous");
  });
});

describe("NDJSON parser", () => {
  it("handles events split across chunks and skips bad lines", () => {
    const parse = createNdjsonParser();
    expect(parse('{"type":"log","agent":"devil","mess')).toEqual([]);
    const events = parse('age":"hi"}\nnot json\n{"type":"error","message":"x"}\n');
    expect(events).toEqual([
      { type: "log", agent: "devil", message: "hi" },
      { type: "error", message: "x" },
    ]);
  });
});

describe("format", () => {
  it("formats rupees in Indian style", () => expect(inr(150000)).toContain("1,50,000"));
  it("computes safe percentages", () => {
    expect(percent(25, 100)).toBe(25);
    expect(percent(1, 0)).toBe(0);
  });
  it("formats dates", () => expect(formatDate("2026-12-30")).toContain("Dec"));
  it("buckets lead times", () => {
    expect(leadBucket(20)).toBe("2+ weeks before");
    expect(leadBucket(10)).toBe("1–2 weeks before");
    expect(leadBucket(3)).toBe("This week");
    expect(leadBucket(1)).toBe("Day before");
    expect(leadBucket(0)).toBe("Event day");
  });
});

describe("extractJson", () => {
  it("pulls JSON out of fenced model output", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
  it("throws when there is no JSON", () => {
    expect(() => extractJson("sorry")).toThrow();
  });
});

describe("modelJsonSchema", () => {
  it("keeps structure and enums but drops decoding-heavy constraints", async () => {
    const { modelJsonSchema } = await import("@/lib/agents/gemini");
    const { PlanSchema } = await import("@/lib/types");
    const text = JSON.stringify(modelJsonSchema(PlanSchema));
    expect(text).toContain('"enum"');
    expect(text).toContain('"schedule"');
    expect(text).not.toMatch(/maxLength|pattern|maxItems/);
  });
});

describe("parseSharedResult", () => {
  it("accepts a valid shared plan and rejects tampered data", async () => {
    const { parseSharedResult } = await import("@/lib/firebase");
    const { goodPlan, input } = await import("./fixtures");
    const ok = {
      input,
      plan: goodPlan,
      breakdown: { summary: "", assumptions: [], steps: [] },
      rounds: [],
      remaining: [],
      mode: "gemini",
      durationMs: 1,
    };
    expect(parseSharedResult(ok)?.plan.title).toBe(goodPlan.title);
    expect(parseSharedResult({ ...ok, plan: { title: "x" } })).toBeNull();
    expect(parseSharedResult("nope")).toBeNull();
  });
});
