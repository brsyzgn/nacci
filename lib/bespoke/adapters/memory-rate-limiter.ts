import type { RateLimiter, RateLimitRule } from "./types";

/**
 * Sliding-window limiter held in process memory.
 * GOOD FOR: development and a single long-lived server.
 * NOT ENOUGH FOR: serverless / multi-instance production — state is per
 * instance. Swap for a shared store (e.g. Upstash Redis `@upstash/ratelimit`,
 * or a Postgres counter) by implementing the same `RateLimiter` interface.
 */
const buckets: Map<string, number[]> =
  ((globalThis as unknown as { __dlRateBuckets?: Map<string, number[]> }).__dlRateBuckets ??= new Map());

export class MemoryRateLimiter implements RateLimiter {
  async check(key: string, rule: RateLimitRule) {
    const now = Date.now();
    const hits = (buckets.get(key) ?? []).filter((t) => now - t < rule.windowMs);
    if (hits.length >= rule.limit) {
      buckets.set(key, hits);
      return { ok: false, retryAfterSec: Math.ceil((rule.windowMs - (now - hits[0])) / 1000) };
    }
    hits.push(now);
    buckets.set(key, hits);
    // opportunistic cleanup
    if (buckets.size > 5_000) {
      for (const [k, v] of buckets) if (!v.some((t) => now - t < rule.windowMs)) buckets.delete(k);
    }
    return { ok: true, retryAfterSec: 0 };
  }
}
