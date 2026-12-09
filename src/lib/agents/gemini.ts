/**
 * Thin Gemini wrapper: structured JSON output validated by Zod,
 * with a timeout and one retry on malformed output.
 */
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { CONFIG } from "../config";

export interface LlmRequest<T> {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  temperature?: number;
}

export interface LlmClient {
  generate<T>(req: LlmRequest<T>): Promise<T>;
}

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = CONFIG.llmTimeoutMs;

const CONSTRAINT_KEYS = new Set([
  "maxLength",
  "minLength",
  "pattern",
  "maxItems",
  "minItems",
  "maximum",
  "minimum",
  "exclusiveMaximum",
  "exclusiveMinimum",
  "format",
  "$schema",
  "default",
]);

/**
 * JSON schema for the model: structure and enums only. Length/range constraints
 * make Gemini's constrained decoder too large, so they are enforced by Zod afterwards.
 */
export function modelJsonSchema(schema: z.ZodType): unknown {
  const strip = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(strip);
    if (node && typeof node === "object") {
      return Object.fromEntries(
        Object.entries(node as Record<string, unknown>)
          .filter(([key]) => !CONSTRAINT_KEYS.has(key))
          .map(([key, value]) => [key, strip(value)]),
      );
    }
    return node;
  };
  return strip(z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }));
}

/** Extracts the first JSON object from a model reply (tolerates code fences). */
export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("Model reply contained no JSON object");
  return JSON.parse(text.slice(start, end + 1));
}

/**
 * Runs `call` with a timeout, retrying once on any failure (network error,
 * timeout or output that fails schema validation).
 */
export async function withRetry<T>(
  call: (signal: AbortSignal) => Promise<T>,
  attempts = 2,
  timeoutMs: number = TIMEOUT_MS,
): Promise<T> {
  let lastError: unknown = new Error("LLM request failed");
  for (let attempt = 0; attempt < attempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await call(controller.signal);
    } catch (error) {
      lastError = error;
      if (isClientError(error)) break; // quota, auth or bad model: retrying cannot help
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

/** True for HTTP 4xx failures (e.g. 429 quota, 403 auth, 404 unknown model) reported by the SDK or gateway. */
export function isClientError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /"code":\s*4\d\d|HTTP 4\d\d/.test(message);
}

export function createGeminiClient(apiKey: string, model: string = DEFAULT_MODEL): LlmClient {
  const ai = new GoogleGenAI({ apiKey });
  return {
    generate: <T>({ system, prompt, schema, temperature = 0.4 }: LlmRequest<T>): Promise<T> =>
      withRetry(async (abortSignal) => {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: system,
            temperature,
            responseMimeType: "application/json",
            responseJsonSchema: modelJsonSchema(schema),
            abortSignal,
          },
        });
        return schema.parse(extractJson(response.text ?? ""));
      }),
  };
}
