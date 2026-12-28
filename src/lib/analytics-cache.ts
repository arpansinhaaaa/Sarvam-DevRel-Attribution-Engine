import {
  cachedValue,
  clearSharedCache,
  getCacheValue,
  setCacheValue,
} from "@/lib/shared-cache";

/**
 * Cache for expensive analytics reads.
 *
 * Backed by the shared cache (Upstash Redis when configured, in-process
 * fallback otherwise). The TTL is short so dashboards can lag behind a
 * mutation by at most the TTL. Mutations bump a per-organisation version so
 * the next read misses the old entries immediately.
 */

export const DEFAULT_ANALYTICS_CACHE_TTL_MS = 30_000;
const ANALYTICS_VERSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function analyticsVersionKey(organisationId: string): string {
  return `analytics:version:${organisationId}`;
}

async function getAnalyticsVersion(organisationId: string): Promise<string> {
  const version = await getCacheValue<string>(
    analyticsVersionKey(organisationId),
  );
  return version ?? "0";
}

/** Bumps the analytics cache version for one organisation after a mutation. */
export async function bumpAnalyticsVersion(
  organisationId: string,
): Promise<void> {
  const version = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await setCacheValue(
    analyticsVersionKey(organisationId),
    version,
    ANALYTICS_VERSION_TTL_MS,
  );
}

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
  organisationId?: string,
): Promise<T> {
  if (!organisationId) {
    return cachedValue(key, loader, ttlMs);
  }
  const version = await getAnalyticsVersion(organisationId);
  return cachedValue(`${key}:v=${version}`, loader, ttlMs);
}
