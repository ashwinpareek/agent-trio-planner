/**
 * Thin Gemini wrapper: structured JSON output validated by Zod,
 * with a timeout and one retry on malformed output.
 */
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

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
const TIMEOUT_MS = 45_000;

/** Extracts the first JSON object from a model reply (tolerates code fences). */
export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("Model reply contained no JSON object");
  return JSON.parse(text.slice(start, end + 1));
}

export function createGeminiClient(apiKey: string, model: string = DEFAULT_MODEL): LlmClient {
  const ai = new GoogleGenAI({ apiKey });

  return {
    async generate<T>({ system, prompt, schema, temperature = 0.4 }: LlmRequest<T>): Promise<T> {
      let lastError: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
        try {
          const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: system,
              temperature,
              responseMimeType: "application/json",
              responseJsonSchema: z.toJSONSchema(schema, { io: "input" }),
              abortSignal: controller.signal,
            },
          });
          return schema.parse(extractJson(response.text ?? ""));
        } catch (error) {
          lastError = error;
        } finally {
          clearTimeout(timer);
        }
      }
      throw lastError instanceof Error ? lastError : new Error("Gemini request failed");
    },
  };
}
