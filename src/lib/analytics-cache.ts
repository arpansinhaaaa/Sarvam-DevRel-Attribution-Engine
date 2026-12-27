import { cachedValue, clearSharedCache } from "@/lib/shared-cache";

/**
 * Cache for expensive analytics reads.
 *
 * Backed by the shared cache (Upstash Redis when configured, in-process
 * fallback otherwise). The TTL is short so dashboards can lag behind a
 * mutation by at most the TTL. Writes are not invalidated explicitly.
 */

export const DEFAULT_ANALYTICS_CACHE_TTL_MS = 30_000;

/** Clears cached analytics values. Intended for tests and manual resets. */
export function clearAnalyticsCache(): void {
  clearSharedCache();
}

/**
 * Returns a cached value for `key`, or runs `loader` once and caches the
 * resolved value for `ttlMs`. Concurrent callers for the same key share one
 * in-flight promise. A non-positive TTL disables caching.
 */
export async function cachedAnalytics<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs: number = DEFAULT_ANALYTICS_CACHE_TTL_MS,
): Promise<T> {
  return cachedValue(key, loader, ttlMs);
}
