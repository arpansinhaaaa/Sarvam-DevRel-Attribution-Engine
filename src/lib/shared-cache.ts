/**
 * Shared cache for expensive, organisation-scoped reads.
 *
 * When Upstash Redis is configured (UPSTASH_REDIS_REST_URL and
 * UPSTASH_REDIS_REST_TOKEN), values are stored in Redis so every serverless
 * instance shares one cache. When Upstash is not configured or unreachable,
 * the cache falls back to an in-process Map. A cache failure never fails the
 * request: the loader simply runs.
 *
 * Values are serialised with a Date-safe JSON format so Date fields (for
 * example event start times in hub metrics) keep their type after a round
 * trip through Redis.
 */

export const CACHE_KEY_PREFIX = "buildtrail:cache:v1:";
export const DEFAULT_SHARED_CACHE_TTL_MS = 30_000;
const REDIS_TIMEOUT_MS = 1_500;
const MAX_LOCAL_ENTRIES = 500;
const DATE_MARKER = "__buildtrail_date__";

type LocalEntry = {
  value: unknown;
  expiresAt: number;
};

const localEntries = new Map<string, LocalEntry>();
const inFlight = new Map<string, Promise<unknown>>();

type RedisConfig = { url: string; token: string };

function getRedisConfig(): RedisConfig | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

export function cacheKey(key: string): string {
  return `${CACHE_KEY_PREFIX}${key}`;
}

function serialize(value: unknown): string {
  return JSON.stringify(value, function replacer(this: unknown, key, val) {
    const original =
      this && typeof this === "object"
        ? (this as Record<string, unknown>)[key]
        : undefined;
    if (original instanceof Date) {
      return { [DATE_MARKER]: original.toISOString() };
    }
    return val;
  });
}

function deserialize<T>(raw: string): T {
  return JSON.parse(raw, (_key, value) => {
    if (
      value &&
      typeof value === "object" &&
      DATE_MARKER in (value as Record<string, unknown>)
    ) {
      const iso = (value as Record<string, unknown>)[DATE_MARKER];
      if (typeof iso === "string") return new Date(iso);
    }
    return value;
  }) as T;
}

async function redisCommand(
  config: RedisConfig,
  command: unknown[],
): Promise<{ result?: unknown } | null> {
  try {
    const response = await fetch(config.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    return (await response.json()) as { result?: unknown };
  } catch {
    return null;
  }
}

async function readRedis<T>(
  config: RedisConfig,
  key: string,
): Promise<{ status: "hit"; value: T } | { status: "miss" } | { status: "error" }> {
  const response = await redisCommand(config, ["GET", key]);
  if (!response) return { status: "error" };
  if (typeof response.result !== "string") return { status: "miss" };
  try {
    return { status: "hit", value: deserialize<T>(response.result) };
  } catch {
    return { status: "miss" };
  }
}

async function writeRedis(
  config: RedisConfig,
  key: string,
  value: unknown,
  ttlMs: number,
): Promise<void> {
  try {
    await redisCommand(config, [
      "SET",
      key,
      serialize(value),
      "PX",
      String(Math.max(1, Math.round(ttlMs))),
    ]);
  } catch {
    // Best effort: a cache write failure must not fail the request.
  }
}

async function deleteRedis(config: RedisConfig, key: string): Promise<void> {
  await redisCommand(config, ["DEL", key]);
}

function readLocal<T>(key: string): T | undefined {
  const entry = localEntries.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    localEntries.delete(key);
    return undefined;
  }
  // Refresh insertion order so the most recently used key is evicted last.
  localEntries.delete(key);
  localEntries.set(key, entry);
  return entry.value as T;
}

function writeLocal(key: string, value: unknown, ttlMs: number): void {
  localEntries.set(key, { value, expiresAt: Date.now() + ttlMs });
  while (localEntries.size > MAX_LOCAL_ENTRIES) {
    const oldestKey = localEntries.keys().next().value;
    if (oldestKey === undefined) break;
    localEntries.delete(oldestKey);
  }
}

/**
 * Returns a cached value for `key`, or runs `loader` once and caches the
 * resolved value for `ttlMs`. Concurrent callers for the same key share one
 * in-flight promise. A non-positive TTL disables caching.
 */
export async function cachedValue<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs: number = DEFAULT_SHARED_CACHE_TTL_MS,
): Promise<T> {
  if (ttlMs <= 0) {
    return loader();
  }
  const fullKey = cacheKey(key);
  const pending = inFlight.get(fullKey);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = (async () => {
    const redis = getRedisConfig();
    if (redis) {
      const result = await readRedis<T>(redis, fullKey);
      if (result.status === "hit") return result.value;
      if (result.status === "error") {
        const local = readLocal<T>(fullKey);
        if (local !== undefined) return local;
      }
      const value = await loader();
      await writeRedis(redis, fullKey, value, ttlMs);
      writeLocal(fullKey, value, ttlMs);
      return value;
    }

    const local = readLocal<T>(fullKey);
    if (local !== undefined) return local;
    const value = await loader();
    writeLocal(fullKey, value, ttlMs);
    return value;
  })().finally(() => {
    inFlight.delete(fullKey);
  });

  inFlight.set(fullKey, promise);
  return promise;
}

/** Reads a value without populating the cache. */
export async function getCacheValue<T>(key: string): Promise<T | undefined> {
  const fullKey = cacheKey(key);
  const redis = getRedisConfig();
  if (redis) {
    const result = await readRedis<T>(redis, fullKey);
    if (result.status === "hit") return result.value;
    if (result.status === "error") return readLocal<T>(fullKey);
    return undefined;
  }
  return readLocal<T>(fullKey);
}

/** Writes a value to the shared cache and the local fallback. */
export async function setCacheValue(
  key: string,
  value: unknown,
  ttlMs: number = DEFAULT_SHARED_CACHE_TTL_MS,
): Promise<void> {
  const fullKey = cacheKey(key);
  writeLocal(fullKey, value, ttlMs);
  const redis = getRedisConfig();
  if (redis) {
    await writeRedis(redis, fullKey, value, ttlMs);
  }
}

/** Deletes one key from the shared cache and the local fallback. */
export async function invalidateCacheKey(key: string): Promise<void> {
  const fullKey = cacheKey(key);
  localEntries.delete(fullKey);
  const redis = getRedisConfig();
  if (redis) {
    await deleteRedis(redis, fullKey);
  }
}

/** Deletes several keys from the shared cache and the local fallback. */
export async function invalidateCacheKeys(keys: string[]): Promise<void> {
  await Promise.all(keys.map((key) => invalidateCacheKey(key)));
}

/** Clears the in-process cache. Intended for tests and manual resets. */
export function clearSharedCache(): void {
  localEntries.clear();
  inFlight.clear();
}
