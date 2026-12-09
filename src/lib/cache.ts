/**
 * Small in-memory LRU cache with TTL. Identical requests reuse the last result,
 * which saves Gemini calls (cost, latency and quota).
 */
export class TtlCache<V> {
  private readonly store = new Map<string, { value: V; expires: number }>();

  constructor(
    private readonly maxEntries = 100,
    private readonly ttlMs = 10 * 60_000,
  ) {}

  get(key: string, now: number = Date.now()): V | undefined {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expires <= now) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh recency.
    this.store.delete(key);
    this.store.set(key, hit);
    return hit.value;
  }

  set(key: string, value: V, now: number = Date.now()): void {
    this.store.delete(key);
    this.store.set(key, { value, expires: now + this.ttlMs });
    while (this.store.size > this.maxEntries) {
      const oldest = this.store.keys().next().value;
      if (oldest === undefined) break;
      this.store.delete(oldest);
    }
  }

  get size(): number {
    return this.store.size;
  }
}

/** Stable cache key: object keys sorted so property order does not matter. */
export function cacheKey<T extends object>(value: T): string {
  const entries = Object.entries(value).sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(entries);
}
