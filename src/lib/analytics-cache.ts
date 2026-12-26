/**
 * Small in-process TTL cache for expensive analytics reads.
 *
 * Serverless instances are short-lived, so this is not a shared cache. It
 * removes duplicate work inside one instance (for example, the overview,
 * leaderboard and geography endpoints all compute the same metrics for the
 * same filter set) and keeps a short stale window that is safe for
 * dashboards. Writes are not invalidated explicitly; the TTL bounds how long
 * a dashboard can lag behind a mutation.
 */

type CacheEntry = {
  value: unknown;
  expiresAt: number;
};

export const DEFAULT_ANALYTICS_CACHE_TTL_MS = 10_000;
const MAX_ENTRIES = 200;

const entries = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<unknown>>();

function prune(now: number): void {
  for (const [key, entry] of entries) {
    if (entry.expiresAt <= now) {
      entries.delete(key);
    }
  }
  while (entries.size > MAX_ENTRIES) {
    const oldestKey = entries.keys().next().value;
    if (oldestKey === undefined) break;
    entries.delete(oldestKey);
  }
}

/** Clears cached analytics values. Intended for tests and manual resets. */
export function clearAnalyticsCache(): void {
  entries.clear();
  inFlight.clear();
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
  if (ttlMs <= 0) {
    return loader();
  }

  const now = Date.now();
  const hit = entries.get(key);
  if (hit && hit.expiresAt > now) {
    // Refresh insertion order so the most recently used key is evicted last.
    entries.delete(key);
    entries.set(key, hit);
    return hit.value as T;
  }
  if (hit) {
    entries.delete(key);
  }

  const pending = inFlight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = loader()
    .then((value) => {
      entries.set(key, { value, expiresAt: Date.now() + ttlMs });
      prune(Date.now());
      return value;
    })
    .finally(() => {
      inFlight.delete(key);
    });
  inFlight.set(key, promise);
  return promise;
}
