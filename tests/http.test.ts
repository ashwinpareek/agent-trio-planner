import { describe, expect, it } from "vitest";
import { isSameOrigin, readJsonBody } from "@/lib/http";

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request("https://occasio.app/api/plan", { method: "POST", body, headers });

describe("readJsonBody", () => {
  it("parses valid JSON", async () => {
    expect(await readJsonBody(post('{"a":1}'), 100)).toEqual({ ok: true, body: { a: 1 } });
  });
  it("rejects malformed JSON with 400", async () => {
    expect(await readJsonBody(post("{oops"), 100)).toMatchObject({ ok: false, status: 400 });
  });
  it("rejects bodies over the limit even when Content-Length is missing or wrong", async () => {
    const big = JSON.stringify({ notes: "x".repeat(200) });
    expect(await readJsonBody(post(big), 100)).toMatchObject({ ok: false, status: 413 });
    expect(await readJsonBody(post("{}", { "content-length": "999" }), 100)).toMatchObject({ status: 413 });
  });
});

describe("isSameOrigin", () => {
  it("allows requests without an Origin header and from the same host", () => {
    expect(isSameOrigin(post("{}"))).toBe(true);
    expect(isSameOrigin(post("{}", { origin: "https://occasio.app" }))).toBe(true);
  });
  it("blocks other sites and malformed origins", () => {
    expect(isSameOrigin(post("{}", { origin: "https://evil.example" }))).toBe(false);
    expect(isSameOrigin(post("{}", { origin: "not a url" }))).toBe(false);
  });
});
