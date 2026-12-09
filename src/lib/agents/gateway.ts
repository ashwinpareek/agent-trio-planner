/**
 * Gemini through Vercel AI Gateway (OpenAI-compatible API), authenticated with the
 * deployment's Vercel OIDC token, so no extra secret is stored. Used as a fallback
 * when the direct Gemini API key is rejected (e.g. free tier unavailable).
 */
import { z } from "zod";
import { extractJson, type LlmClient, type LlmRequest } from "./gemini";

export const GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
export const GATEWAY_MODEL = "google/gemini-2.5-flash";
const TIMEOUT_MS = 45_000;

type TokenSource = () => Promise<string>;

export function createGatewayClient(getToken: TokenSource, model: string = GATEWAY_MODEL, fetchImpl: typeof fetch = fetch): LlmClient {
  return {
    async generate<T>({ system, prompt, schema, temperature = 0.4 }: LlmRequest<T>): Promise<T> {
      let lastError: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
        try {
          const res = await fetchImpl(GATEWAY_URL, {
            method: "POST",
            signal: controller.signal,
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${await getToken()}` },
            body: JSON.stringify({
              model,
              temperature,
              messages: [
                { role: "system", content: system },
                { role: "user", content: prompt },
              ],
              response_format: {
                type: "json_schema",
                json_schema: { name: "output", strict: false, schema: z.toJSONSchema(schema, { io: "input" }) },
              },
            }),
          });
          if (!res.ok) throw new Error(`Gateway HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
          const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
          return schema.parse(extractJson(data.choices?.[0]?.message?.content ?? ""));
        } catch (error) {
          lastError = error;
        } finally {
          clearTimeout(timer);
        }
      }
      throw lastError instanceof Error ? lastError : new Error("Gateway request failed");
    },
  };
}

/**
 * Tries each client in order. A client that fails is skipped for the next
 * `cooldownMs`, so a rejected key does not add latency to every call.
 */
export function createFailoverClient(clients: LlmClient[], onFailover: (index: number, error: unknown) => void = () => {}, cooldownMs = 5 * 60_000): LlmClient {
  const disabledUntil = new Map<number, number>();
  return {
    async generate<T>(req: LlmRequest<T>): Promise<T> {
      let lastError: unknown = new Error("No LLM client available");
      for (const [index, client] of clients.entries()) {
        if ((disabledUntil.get(index) ?? 0) > Date.now()) continue;
        try {
          return await client.generate(req);
        } catch (error) {
          lastError = error;
          disabledUntil.set(index, Date.now() + cooldownMs);
          onFailover(index, error);
        }
      }
      throw lastError;
    },
  };
}
