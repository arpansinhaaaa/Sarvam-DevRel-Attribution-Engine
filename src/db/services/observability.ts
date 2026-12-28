import { desc, eq } from "drizzle-orm";
import { checkDatabaseHealth, getDb } from "@/db";
import { cronRuns, integrations } from "@/db/schema";
import {
  evaluateAlerts,
  type AlertEvaluationInput,
  type ObservabilityAlert,
} from "@/lib/alerts";
import {
  deriveIntegrationHealth,
  type IntegrationHealthStatus,
} from "@/lib/integration-health";
import {
  evaluateCronHealth,
  evaluateIntegrationHealth,
  type CronHealth,
  type IntegrationHealthSummary,
} from "@/lib/health-checks";
import { logger } from "@/lib/logger";
import {
  getRecentErrors,
  getRecentSlowQueries,
  type RecentError,
  type RecentSlowQuery,
} from "@/lib/observability";

export { evaluateAlerts, type AlertEvaluationInput, type ObservabilityAlert };

export type CronRunRow = {
  id: string;
  job: string;
  status: string;
  startedAt: Date;
  finishedAt: Date;
  durationMs: number;
  summary: Record<string, unknown> | null;
  error: string | null;
};

export type IntegrationHealthRow = {
  id: string;
  name: string;
  provider: string;
  status: string;
  health: IntegrationHealthStatus;
  lastEventAt: Date | null;
  failureCount: number;
  lastError: string | null;
  lastErrorAt: Date | null;
};

export type ObservabilitySnapshot = {
  generatedAt: string;
  database: { ok: boolean; latencyMs: number };
  cronRuns: CronRunRow[];
  integrationHealth: IntegrationHealthRow[];
  recentErrors: RecentError[];
  recentSlowQueries: RecentSlowQuery[];
  alerts: ObservabilityAlert[];
};

/**
 * Records one cron run. Never throws so a logging failure cannot turn a
 * successful cron response into a 500.
 */
export async function recordCronRun(input: {
  job: string;
  status: "ok" | "failed";
  startedAt: Date;
  finishedAt?: Date;
  summary?: Record<string, unknown>;
  error?: string;
}): Promise<void> {
  try {
    const db = getDb();
    const finishedAt = input.finishedAt ?? new Date();
    await db.insert(cronRuns).values({
      job: input.job,
      status: input.status,
      startedAt: input.startedAt,
      finishedAt,
      durationMs: Math.max(0, finishedAt.getTime() - input.startedAt.getTime()),
      summary: input.summary ?? null,
      error: input.error ?? null,
    });
  } catch (error) {
    logger.warn("Failed to record cron run.", {
      job: input.job,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

export async function listRecentCronRuns(
  limit = 20,
): Promise<CronRunRow[]> {
  const db = getDb();
  return db
    .select({
      id: cronRuns.id,
      job: cronRuns.job,
      status: cronRuns.status,
      startedAt: cronRuns.startedAt,
      finishedAt: cronRuns.finishedAt,
      durationMs: cronRuns.durationMs,
      summary: cronRuns.summary,
      error: cronRuns.error,
    })
    .from(cronRuns)
    .orderBy(desc(cronRuns.startedAt))
    .limit(limit);
}

export async function listIntegrationHealthForOrganisation(
  organisationId: string,
): Promise<IntegrationHealthRow[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: integrations.id,
      name: integrations.name,
      provider: integrations.provider,
      status: integrations.status,
      lastEventAt: integrations.lastEventAt,
      failureCount: integrations.failureCount,
      lastError: integrations.lastError,
      lastErrorAt: integrations.lastErrorAt,
    })
    .from(integrations)
    .where(eq(integrations.organisationId, organisationId))
    .orderBy(desc(integrations.createdAt));
  return rows.map((row) => ({
    ...row,
    health: deriveIntegrationHealth({
      status: row.status,
      lastEventAt: row.lastEventAt,
      failureCount: row.failureCount,
      lastErrorAt: row.lastErrorAt,
    }),
  }));
}

export async function getObservabilitySnapshot(
  organisationId: string,
): Promise<ObservabilitySnapshot> {
  const [database, cronRunRows, integrationHealth] = await Promise.all([
    checkDatabaseHealth(),
    listRecentCronRuns(20),
    listIntegrationHealthForOrganisation(organisationId),
  ]);
  const recentErrors = getRecentErrors();
  const recentSlowQueries = getRecentSlowQueries();
  const alerts = evaluateAlerts({
    databaseOk: database.ok,
    databaseLatencyMs: database.latencyMs,
    cronRuns: cronRunRows,
    integrationHealth: integrationHealth.map((item) => ({
      name: item.name,
      status: item.health,
      failureCount: item.failureCount,
    })),
    recentErrors,
    recentSlowQueries,
  });
  return {
    generatedAt: new Date().toISOString(),
    database: { ok: database.ok, latencyMs: database.latencyMs },
    cronRuns: cronRunRows,
    integrationHealth,
    recentErrors,
    recentSlowQueries,
    alerts,
  };
}

/**
 * System-level checks for the public health endpoint: cron staleness and
 * aggregate integration delivery health. Never returns organisation names.
 */
export async function getSystemHealthChecks(): Promise<{
  cron: CronHealth;
  integrations: IntegrationHealthSummary;
}> {
  const db = getDb();
  const [cronRuns, integrationRows] = await Promise.all([
    listRecentCronRuns(50),
    db
      .select({
        status: integrations.status,
        lastEventAt: integrations.lastEventAt,
        failureCount: integrations.failureCount,
        lastErrorAt: integrations.lastErrorAt,
      })
      .from(integrations),
  ]);
  return {
    cron: evaluateCronHealth(cronRuns),
    integrations: evaluateIntegrationHealth(integrationRows),
  };
}
