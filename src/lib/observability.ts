/**
 * Best-effort in-process observability buffers for the current server
 * instance. They power the "recent errors" and "recent slow queries" panels
 * on the observability dashboard. They reset on a cold start, so the
 * dashboard labels them as this instance only. Durable signals (cron runs,
 * integration health, database health) come from the database.
 */

export type RecentError = {
  at: string;
  message: string;
  route?: string;
  requestId?: string;
};

export type RecentSlowQuery = {
  at: string;
  label: string;
  durationMs: number;
};

const MAX_RECENT = 50;
const recentErrors: RecentError[] = [];
const recentSlowQueries: RecentSlowQuery[] = [];

export function recordRecentError(input: {
  message: string;
  route?: string;
  requestId?: string;
}): void {
  recentErrors.unshift({
    at: new Date().toISOString(),
    message: input.message.slice(0, 500),
    ...(input.route ? { route: input.route } : {}),
    ...(input.requestId ? { requestId: input.requestId } : {}),
  });
  if (recentErrors.length > MAX_RECENT) recentErrors.length = MAX_RECENT;
}

export function recordRecentSlowQuery(input: {
  label: string;
  durationMs: number;
}): void {
  recentSlowQueries.unshift({
    at: new Date().toISOString(),
    label: input.label,
    durationMs: input.durationMs,
  });
  if (recentSlowQueries.length > MAX_RECENT) {
    recentSlowQueries.length = MAX_RECENT;
  }
}

export function getRecentErrors(): RecentError[] {
  return [...recentErrors];
}

export function getRecentSlowQueries(): RecentSlowQuery[] {
  return [...recentSlowQueries];
}

export function resetObservabilityForTests(): void {
  recentErrors.length = 0;
  recentSlowQueries.length = 0;
}
