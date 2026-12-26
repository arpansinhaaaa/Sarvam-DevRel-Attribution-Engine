import { recordCronRun } from "@/db/services/observability";

/** Records a successful cron run for the observability dashboard. */
export async function recordCronSuccess(
  job: string,
  startedAt: Date,
  summary?: Record<string, unknown>,
): Promise<void> {
  await recordCronRun({ job, status: "ok", startedAt, summary });
}

/** Records a failed cron run for the observability dashboard. */
export async function recordCronFailure(
  job: string,
  startedAt: Date,
  error: unknown,
): Promise<void> {
  await recordCronRun({
    job,
    status: "failed",
    startedAt,
    error: error instanceof Error ? error.message : "Unknown error",
  });
}
