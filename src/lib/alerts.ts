export type ObservabilityAlert = {
  id: string;
  severity: "critical" | "warning";
  title: string;
  detail: string;
};

export type AlertEvaluationInput = {
  databaseOk: boolean;
  databaseLatencyMs: number;
  cronRuns: Array<{
    job: string;
    status: string;
    finishedAt: Date | string;
  }>;
  integrationHealth: Array<{
    name: string;
    status: string;
    failureCount: number;
  }>;
  recentErrors: Array<{ at: string }>;
  recentSlowQueries: Array<{ at: string }>;
  now?: Date;
};

/**
 * Pure alert rules. Returns the active alerts for the dashboard and the
 * observability API. Thresholds are intentionally simple and documented so
 * they are easy to tune.
 */
export function evaluateAlerts(
  input: AlertEvaluationInput,
): ObservabilityAlert[] {
  const alerts: ObservabilityAlert[] = [];

  if (!input.databaseOk) {
    alerts.push({
      id: "database_unavailable",
      severity: "critical",
      title: "Database unavailable",
      detail: "The health check could not reach the database.",
    });
  } else if (input.databaseLatencyMs > 1_000) {
    alerts.push({
      id: "database_latency",
      severity: "warning",
      title: "Database latency high",
      detail: `The health check took ${input.databaseLatencyMs} ms.`,
    });
  }

  const latestByJob = new Map<
    string,
    { job: string; status: string; finishedAt: Date | string }
  >();
  for (const run of input.cronRuns) {
    if (!latestByJob.has(run.job)) latestByJob.set(run.job, run);
  }
  for (const run of latestByJob.values()) {
    if (run.status !== "ok") {
      alerts.push({
        id: `cron_failed_${run.job}`,
        severity: "critical",
        title: `Cron job failed: ${run.job}`,
        detail: `The latest run finished with status ${run.status}.`,
      });
    }
  }

  for (const integration of input.integrationHealth) {
    if (integration.status === "errors") {
      alerts.push({
        id: `integration_errors_${integration.name}`,
        severity: "warning",
        title: `Integration delivery errors: ${integration.name}`,
        detail: `${integration.failureCount} rejected deliveries recorded.`,
      });
    }
  }

  const now = input.now ?? new Date();
  const oneHourAgo = now.getTime() - 60 * 60 * 1_000;
  const recentErrorCount = input.recentErrors.filter(
    (entry) => new Date(entry.at).getTime() >= oneHourAgo,
  ).length;
  if (recentErrorCount > 10) {
    alerts.push({
      id: "error_spike",
      severity: "warning",
      title: "Error spike",
      detail: `${recentErrorCount} errors recorded in the last hour on this instance.`,
    });
  }
  const recentSlowCount = input.recentSlowQueries.filter(
    (entry) => new Date(entry.at).getTime() >= oneHourAgo,
  ).length;
  if (recentSlowCount > 5) {
    alerts.push({
      id: "slow_query_spike",
      severity: "warning",
      title: "Slow query spike",
      detail: `${recentSlowCount} slow queries recorded in the last hour on this instance.`,
    });
  }

  return alerts;
}
