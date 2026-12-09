import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/plan/route";
import { GET } from "@/app/api/health/route";
import { createNdjsonParser } from "@/lib/stream";
import type { TrioEvent } from "@/lib/types";

const future = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
const req = (body: unknown, ip = "10.0.0.1") =>
  new Request("http://localhost/api/plan", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

async function readAll(res: Response): Promise<TrioEvent[]> {
  const parse = createNdjsonParser();
  const text = await res.text();
  return parse(`${text}\n`);
}

describe("POST /api/plan", () => {
  it("streams a full offline plan when no Gemini key is set", async () => {
    delete process.env.GEMINI_API_KEY;
    const res = await POST(req({ eventType: "Hackathon", date: future, budget: 80000, guests: 120 }, "1.1.1.1"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("ndjson");
    const events = await readAll(res);
    const result = events.find((e) => e.type === "result");
    expect(result).toBeDefined();
    expect(events.some((e) => e.type === "review")).toBe(true);
  });

  it("does not cache offline fallback plans", async () => {
    const body = { eventType: "Workshop", date: future, budget: 30000, guests: 40 };
    await readAll(await POST(req(body, "2.2.2.2")));
    const events = await readAll(await POST(req(body, "2.2.2.2")));
    expect(events.some((e) => e.type === "log" && e.message.includes("reusing"))).toBe(false);
    expect(events.some((e) => e.type === "result")).toBe(true);
  });

  it("rejects invalid JSON, invalid fields, past dates and huge bodies", async () => {
    expect((await POST(req("{oops", "3.3.3.3"))).status).toBe(400);
    const bad = await POST(req({ eventType: "Workshop", date: future, budget: 5, guests: 10 }, "3.3.3.3"));
    expect(bad.status).toBe(400);
    expect((await bad.json()).details[0].field).toBe("budget");
    expect(
      (await POST(req({ eventType: "Workshop", date: "2020-01-01", budget: 5000, guests: 10 }, "3.3.3.3"))).status,
    ).toBe(400);
    expect((await POST(req({ notes: "x".repeat(9000) }, "3.3.3.3"))).status).toBe(413);
  });

  it("rate-limits bursts from one client", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 8; i++) statuses.push((await POST(req("{", "9.9.9.9"))).status);
    expect(statuses).toContain(429);
  });
});

describe("GET /api/health", () => {
  it("reports ok without leaking secrets", async () => {
    process.env.GEMINI_API_KEY = "secret";
    const body = await GET().json();
    expect(body).toEqual({ status: "ok", gemini: true });
    delete process.env.GEMINI_API_KEY;
  });
});
