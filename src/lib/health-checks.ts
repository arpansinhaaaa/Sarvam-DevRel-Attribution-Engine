import {
  deriveIntegrationHealth,
  type IntegrationHealthInput,
} from "@/lib/integration-health";

/**
 * Maximum time between successful runs for each scheduled job. The daily job
 * runs once a day and the weekly report runs on Mondays, so both thresholds
 * include a small grace period for Vercel cron jitter.
 */
export const CRON_JOB_MAX_AGE_MS: Record<string, number> = {
  daily: 26 * 60 * 60 * 1_000,
  "weekly-reports": 8 * 24 * 60 * 60 * 1_000,
};

export type CronHealthRun = {
  job: string;
  status: string;
  finishedAt: Date | string;
};

export type CronHealth = {
  ok: boolean;
  staleJobs: string[];
  failedJobs: string[];
  latest: Array<{
    job: string;
    status: string;
    finishedAt: string | null;
    stale: boolean;
  }>;
};

export type IntegrationHealthSummary = {
  ok: boolean;
  active: number;
  failing: number;
  waiting: number;
};

/**
 * Checks that every expected cron job has a recent successful run. A job with
 * no recorded run is treated as stale so a missing schedule is visible.
 */
export function evaluateCronHealth(
  runs: CronHealthRun[],
  now: Date = new Date(),
): CronHealth {
  const latestByJob = new Map<string, CronHealthRun>();
  for (const run of runs) {
    const current = latestByJob.get(run.job);
    if (
      !current ||
      new Date(run.finishedAt).getTime() >
        new Date(current.finishedAt).getTime()
    ) {
      latestByJob.set(run.job, run);
    }
  }

  const staleJobs: string[] = [];
  const failedJobs: string[] = [];
  const latest: CronHealth["latest"] = [];
  // A brand-new deployment has no cron history until the first scheduled run.
  // Only treat a missing job as stale once at least one expected job has run.
  const hasExpectedRuns = Object.keys(CRON_JOB_MAX_AGE_MS).some((job) =>
    latestByJob.has(job),
  );

  for (const [job, maxAgeMs] of Object.entries(CRON_JOB_MAX_AGE_MS)) {
    const run = latestByJob.get(job);
    if (!run) {
      const stale = hasExpectedRuns;
      if (stale) staleJobs.push(job);
      latest.push({ job, status: "missing", finishedAt: null, stale });
      continue;
    }
    const finishedAt = new Date(run.finishedAt);
    const ageMs = now.getTime() - finishedAt.getTime();
    const stale = ageMs > maxAgeMs;
    if (stale) staleJobs.push(job);
    if (run.status !== "ok") failedJobs.push(job);
    latest.push({
      job,
      status: run.status,
      finishedAt: finishedAt.toISOString(),
      stale,
    });
  }

  return {
    ok: staleJobs.length === 0 && failedJobs.length === 0,
    staleJobs,
    failedJobs,
    latest,
  };
}

/**
 * Aggregates integration delivery health across every organisation. Only
 * counts are returned so the public health endpoint never exposes names.
 */
export function evaluateIntegrationHealth(
  rows: IntegrationHealthInput[],
): IntegrationHealthSummary {
  let active = 0;
  let failing = 0;
  let waiting = 0;
  for (const row of rows) {
    const health = deriveIntegrationHealth(row);
    if (row.status === "active") active += 1;
    if (health === "errors") failing += 1;
    if (health === "waiting") waiting += 1;
  }
  return { ok: failing === 0, active, failing, waiting };
}
