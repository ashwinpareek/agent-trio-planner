/** Tunable limits in one place, so behaviour is easy to review and change. */
export const CONFIG = {
  /** Devil's Advocate review rounds before deterministic repair takes over. */
  maxReviewRounds: 3,
  /** Plans per client IP per minute. */
  rateLimit: { requests: 6, windowMs: 60_000 },
  /** Identical-request cache for Gemini plans. */
  cache: { entries: 100, ttlMs: 10 * 60_000 },
  /** Largest accepted request body. */
  maxBodyBytes: 8_192,
  /** Gemini call timeout. */
  llmTimeoutMs: 45_000,
  /** A provider that fails is skipped for this long. */
  providerCooldownMs: 60_000,
} as const;
