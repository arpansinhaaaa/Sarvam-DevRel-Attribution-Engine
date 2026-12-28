import { logger } from "@/lib/logger";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
};

function checkInMemory(
  key: string,
  limit: number,
  windowMs: number,
  now: number,
): RateLimitResult {
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const bucket = { count: 1, resetAt: now + windowMs };
    buckets.set(key, bucket);
    return { allowed: true, remaining: limit - 1, resetAt: bucket.resetAt };
  }
  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }
  existing.count += 1;
  return {
    allowed: true,
    remaining: limit - existing.count,
    resetAt: existing.resetAt,
  };
}

const UPSTASH_TIMEOUT_MS = 1_500;
const UPSTASH_WARNING_INTERVAL_MS = 60_000;
let lastUpstashWarningAt = 0;

function warnUpstashFallback(): void {
  const now = Date.now();
  if (now - lastUpstashWarningAt < UPSTASH_WARNING_INTERVAL_MS) return;
  lastUpstashWarningAt = now;
  logger.warn("Upstash rate limit unavailable; using in-memory fallback.");
}

const UPSTASH_SCRIPT = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
end
return current
`;

async function checkUpstash(
  url: string,
  token: string,
  key: string,
  limit: number,
  windowMs: number,
  now: number,
): Promise<RateLimitResult | null> {
  try {
    const response = await fetch(url.replace(/\/$/, ""), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        "EVAL",
        UPSTASH_SCRIPT,
        "1",
        key,
        String(windowMs),
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTASH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { result?: unknown };
    const count =
      typeof body.result === "number" ? body.result : Number(body.result);
    if (!Number.isFinite(count)) return null;
    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetAt: now + windowMs,
    };
  } catch {
    return null;
  }
}

/**
 * Fixed-window rate limiter. Uses Upstash Redis when
 * UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are configured, and
 * falls back to an in-memory store for local development or if Upstash is
 * unreachable. The fallback is per server instance, so production should
 * configure Upstash for shared limits across serverless instances.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): Promise<RateLimitResult> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    const result = await checkUpstash(url, token, key, limit, windowMs, now);
    if (result) return result;
    warnUpstashFallback();
  }
  return checkInMemory(key, limit, windowMs, now);
}

export async function enforceUserRateLimit(
  userId: string,
  action: string,
  limit: number,
  windowMs = 60_000,
): Promise<RateLimitResult> {
  return checkRateLimit(`user:${action}:${userId}`, limit, windowMs);
}

export function resetRateLimitStore(): void {
  buckets.clear();
}

/**
 * Prefers x-real-ip, which Vercel sets to the client IP. When it is absent,
 * uses the last non-empty x-forwarded-for entry, which is the value added by
 * the closest trusted proxy. The first entry can be spoofed by the client.
 */
export function clientIpFromHeaders(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const entries = forwarded
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    const lastEntry = entries[entries.length - 1];
    if (lastEntry) {
      return lastEntry;
    }
  }
  return "unknown";
}
