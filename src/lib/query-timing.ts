/**
 * Structured slow-query logging for analytics reads.
 *
 * The threshold defaults to 1000 ms and can be tuned with SLOW_QUERY_MS.
 * Logs are single-line JSON so they can be filtered by `event: "slow_query"`
 * in Vercel or any log drain.
 */

import { logger } from "@/lib/logger";
import { recordRecentSlowQuery } from "@/lib/observability";

const DEFAULT_SLOW_QUERY_MS = 1_000;

export function slowQueryThresholdMs(): number {
  const raw = process.env.SLOW_QUERY_MS;
  if (!raw) return DEFAULT_SLOW_QUERY_MS;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_SLOW_QUERY_MS;
}

export async function withSlowQueryLog<T>(
  label: string,
  meta: Record<string, unknown>,
  run: () => Promise<T>,
): Promise<T> {
  const startedAt = Date.now();
  try {
    return await run();
  } finally {
    const durationMs = Date.now() - startedAt;
    if (durationMs >= slowQueryThresholdMs()) {
      logger.warn("Slow query", {
        event: "slow_query",
        label,
        durationMs,
        ...meta,
      });
      recordRecentSlowQuery({ label, durationMs });
    }
  }
}
