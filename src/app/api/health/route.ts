import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/db";
import { getSystemHealthChecks } from "@/db/services/observability";
import type {
  CronHealth,
  IntegrationHealthSummary,
} from "@/lib/health-checks";
import { APP_VERSION } from "@/lib/version";

export const dynamic = "force-dynamic";

/**
 * Public health endpoint for uptime monitors and deployment checks.
 * Reports database connectivity, cron staleness, aggregate integration
 * delivery health, version and uptime without leaking connection details or
 * organisation data. Returns 503 when the database is unreachable.
 */
export async function GET() {
  const database = await checkDatabaseHealth();
  let cron: CronHealth | null = null;
  let integrations: IntegrationHealthSummary | null = null;
  if (database.ok) {
    try {
      const checks = await getSystemHealthChecks();
      cron = checks.cron;
      integrations = checks.integrations;
    } catch {
      cron = null;
      integrations = null;
    }
  }
  // Integration delivery errors are tenant-level and reported in
  // checks.integrations for visibility. They do not flip the platform status,
  // so one misconfigured webhook cannot page the platform on-call.
  const healthy = database.ok && (cron?.ok ?? true);
  const body = {
    status: healthy ? "ok" : "degraded",
    version: APP_VERSION,
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    checks: {
      database: {
        ok: database.ok,
        latencyMs: database.latencyMs,
        ...(database.ok ? {} : { error: "Database unavailable" }),
      },
      ...(cron ? { cron } : {}),
      ...(integrations ? { integrations } : {}),
    },
  };
  return NextResponse.json(body, {
    status: database.ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
