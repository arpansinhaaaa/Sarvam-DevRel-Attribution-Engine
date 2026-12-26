import { checkDatabaseHealth } from "@/db";
import { listRecentCronRuns } from "@/db/services/observability";
import { APP_VERSION } from "@/lib/version";

export type PublicJobStatus = {
  job: string;
  status: string;
  finishedAt: string | null;
  durationMs: number | null;
};

export type PublicStatus = {
  status: "operational" | "degraded" | "outage";
  database: { ok: boolean; latencyMs: number };
  jobs: PublicJobStatus[];
  version: string;
  timestamp: string;
};

/**
 * Public status snapshot for the /status page and GET /api/status. It only
 * exposes system-level signals: database health, the latest run of each
 * scheduled job, the version and the check time. No organisation data.
 */
export async function getPublicStatus(): Promise<PublicStatus> {
  const database = await checkDatabaseHealth();
  let jobs: PublicJobStatus[] = [];
  try {
    const runs = await listRecentCronRuns(50);
    const latest = new Map<string, PublicJobStatus>();
    for (const run of runs) {
      if (latest.has(run.job)) continue;
      latest.set(run.job, {
        job: run.job,
        status: run.status,
        finishedAt: run.finishedAt.toISOString(),
        durationMs: run.durationMs,
      });
    }
    jobs = [...latest.values()];
  } catch {
    jobs = [];
  }
  const anyFailed = jobs.some((job) => job.status !== "ok");
  const status: PublicStatus["status"] = !database.ok
    ? "outage"
    : anyFailed
      ? "degraded"
      : "operational";
  return {
    status,
    database: { ok: database.ok, latencyMs: database.latencyMs },
    jobs,
    version: APP_VERSION,
    timestamp: new Date().toISOString(),
  };
}
