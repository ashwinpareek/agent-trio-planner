/**
 * Builds the LLM provider chain from environment variables.
 *
 * Order: every Gemini key × model pair (free-tier quotas are per project and per
 * model, so when one returns HTTP 429 the next takes over), then Gemini through
 * Vercel AI Gateway when running on Vercel. Returns null when nothing is configured,
 * in which case the route uses the deterministic offline planner.
 */
import { getVercelOidcToken } from "@vercel/oidc";
import { CONFIG } from "../config";
import { logError } from "../log";
import { createFailoverClient, createGatewayClient } from "./gateway";
import { DEFAULT_MODEL, createGeminiClient, type LlmClient } from "./gemini";

type Env = Readonly<Record<string, string | undefined>>;

/** Splits a comma-separated setting into trimmed, non-empty, unique values. */
export function parseList(value: string | undefined): string[] {
  const items = (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return [...new Set(items)];
}

/** Gemini API keys: the primary list first, then the backup list. */
export function geminiKeys(env: Env): string[] {
  return [...new Set([...parseList(env.GEMINI_API_KEY), ...parseList(env.GEMINI_API_KEY_BACKUP)])];
}

/** Gemini models to try, in order. Falls back to the default model. */
export function geminiModels(env: Env): string[] {
  const models = parseList(env.GEMINI_MODEL);
  return models.length > 0 ? models : [DEFAULT_MODEL];
}

/** Assembles the failover client, or null when no provider is configured. */
export function buildLlm(env: Env = process.env): LlmClient | null {
  const models = geminiModels(env);
  const clients: LlmClient[] = geminiKeys(env).flatMap((key) => models.map((model) => createGeminiClient(key, model)));
  if (env.VERCEL) clients.push(createGatewayClient(() => getVercelOidcToken()));
  if (clients.length === 0) return null;
  return createFailoverClient(
    clients,
    (index, error) => logError(`LLM provider ${index} failed`, error),
    CONFIG.providerCooldownMs,
  );
}
