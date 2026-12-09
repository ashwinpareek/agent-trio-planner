import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { GATEWAY_URL, createFailoverClient, createGatewayClient } from "@/lib/agents/gateway";
import type { LlmClient } from "@/lib/agents/gemini";

const schema = z.object({ ok: z.boolean() });
const reply = (content: string, status = 200) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status,
    headers: { "content-type": "application/json" },
  });

describe("AI Gateway client", () => {
  it("sends an authenticated JSON-schema request and parses the reply", async () => {
    const fetchMock = vi.fn(async () => reply('{"ok":true}'));
    const client = createGatewayClient(
      async () => "oidc-token",
      "google/gemini-2.5-flash",
      fetchMock as unknown as typeof fetch,
    );
    await expect(client.generate({ system: "s", prompt: "p", schema })).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(GATEWAY_URL);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer oidc-token");
    const body = JSON.parse(init.body as string);
    expect(body.model).toBe("google/gemini-2.5-flash");
    expect(body.response_format.type).toBe("json_schema");
    expect(body.messages[0]).toEqual({ role: "system", content: "s" });
  });

  it("reports HTTP 4xx errors without retrying", async () => {
    const fetchMock = vi.fn(async () => new Response("denied", { status: 401 }));
    const client = createGatewayClient(async () => "t", undefined, fetchMock as unknown as typeof fetch);
    let message = "";
    try {
      await client.generate({ system: "s", prompt: "p", schema });
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message).toContain("401");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("failover client", () => {
  const ok: LlmClient = { generate: async <T>() => ({ ok: true }) as T };
  const failing = (): LlmClient & { calls: number } => {
    const c = {
      calls: 0,
      async generate<T>(): Promise<T> {
        c.calls++;
        throw new Error("403 free tier unavailable");
      },
    };
    return c;
  };

  it("falls back to the next provider and remembers the failure", async () => {
    const bad = failing();
    const onFailover = vi.fn();
    const client = createFailoverClient([bad, ok], onFailover);
    await expect(client.generate({ system: "", prompt: "", schema })).resolves.toEqual({ ok: true });
    await client.generate({ system: "", prompt: "", schema });
    expect(bad.calls).toBe(1);
    expect(onFailover).toHaveBeenCalledWith(0, expect.any(Error));
  });

  it("throws when every provider fails", async () => {
    const client = createFailoverClient([failing(), failing()]);
    let message = "";
    try {
      await client.generate({ system: "", prompt: "", schema });
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message).toContain("403");
  });
});
