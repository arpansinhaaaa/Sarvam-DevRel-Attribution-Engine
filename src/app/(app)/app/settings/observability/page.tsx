import Link from "next/link";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  buttonSecondary,
} from "@/components/ui";
import { getObservabilitySnapshot } from "@/db/services/observability";
import { formatDateTime } from "@/lib/format";
import { integrationHealthLabel } from "@/lib/integration-health";
import { canViewObservability } from "@/lib/rbac";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";
import { APP_VERSION } from "@/lib/version";

export const dynamic = "force-dynamic";

export default async function ObservabilityPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Observability" />;
  }
  if (!canViewObservability(membership.role)) {
    return (
      <div className="max-w-4xl space-y-6">
        <PageHeader
          title="Observability"
          description="System health, cron runs, integration health and alerts."
        />
        <SectionCard title="Access denied">
          <p className="text-sm text-ink-muted">
            Only organisation owners and admins can view observability.
          </p>
        </SectionCard>
      </div>
    );
  }

  const snapshot = await getObservabilitySnapshot(membership.organisationId);
  const criticalCount = snapshot.alerts.filter(
    (alert) => alert.severity === "critical",
  ).length;

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Observability"
        description={`${membership.organisationName} · System health, cron runs, integration health and alerts.`}
        actions={
          <Link
            href="/app/settings"
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Back to settings
          </Link>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Database"
          value={snapshot.database.ok ? "Healthy" : "Unavailable"}
        />
        <StatCard
          label="Database latency"
          value={`${snapshot.database.latencyMs} ms`}
        />
        <StatCard label="Active alerts" value={String(snapshot.alerts.length)} />
        <StatCard label="Critical alerts" value={String(criticalCount)} />
      </section>

      <SectionCard
        title="Active alerts"
        description="Evaluated from database health, the latest cron runs, integration delivery health and this instance's recent errors and slow queries."
      >
        {snapshot.alerts.length === 0 ? (
          <EmptyState
            title="No active alerts"
            description="Everything checked is within its threshold."
          />
        ) : (
          <ul className="space-y-2">
            {snapshot.alerts.map((alert) => (
              <li
                key={alert.id}
                className={`rounded-xl border p-4 ${
                  alert.severity === "critical"
                    ? "border-error/30 bg-error-bg"
                    : "border-warning/30 bg-warning-bg"
                }`}
              >
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                  <ProvenanceBadge
                    label={alert.severity === "critical" ? "Critical" : "Warning"}
                    tone={alert.severity === "critical" ? "red" : "amber"}
                  />
                  {alert.title}
                </p>
                <p className="mt-1 text-sm text-ink-muted">{alert.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Cron runs"
        description="The latest scheduled job runs recorded in the database."
      >
        {snapshot.cronRuns.length === 0 ? (
          <EmptyState
            title="No cron runs recorded yet"
            description="Runs appear here after the daily, weekly or scheduled export jobs execute."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Cron runs</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Job</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Started</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Duration</th>
                  <th scope="col" className="py-2 font-medium">Error</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.cronRuns.map((run) => (
                  <tr key={run.id} className="border-b border-line align-top">
                    <td className="py-2 pr-4 font-medium text-ink">{run.job}</td>
                    <td className="py-2 pr-4">
                      <ProvenanceBadge
                        label={run.status}
                        tone={run.status === "ok" ? "green" : "red"}
                      />
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap text-xs text-ink-muted">
                      {formatDateTime(run.startedAt)}
                    </td>
                    <td className="py-2 pr-4 text-xs text-ink-muted">
                      {run.durationMs} ms
                    </td>
                    <td className="py-2 text-xs break-words text-ink-muted">
                      {run.error ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Integration health"
        description="Delivery health for this organisation's integrations."
      >
        {snapshot.integrationHealth.length === 0 ? (
          <EmptyState
            title="No integrations"
            description="Create an integration to see its delivery health here."
            action={
              <Link href="/app/integrations" className={buttonSecondary}>
                Connect an integration
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Integration health</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Integration</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Health</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Failures</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Last event</th>
                  <th scope="col" className="py-2 font-medium">Last error</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.integrationHealth.map((integration) => (
                  <tr
                    key={integration.id}
                    className="border-b border-line align-top"
                  >
                    <td className="py-2 pr-4">
                      <p className="font-medium text-ink">
                        {integration.name}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {integration.provider}
                      </p>
                    </td>
                    <td className="py-2 pr-4 text-ink">
                      {integrationHealthLabel(integration.health)}
                    </td>
                    <td className="py-2 pr-4 text-ink">
                      {integration.failureCount}
                    </td>
                    <td className="py-2 pr-4 text-xs text-ink-muted">
                      {integration.lastEventAt
                        ? formatDateTime(integration.lastEventAt)
                        : "Never"}
                    </td>
                    <td className="py-2 text-xs break-words text-ink-muted">
                      {integration.lastError ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Recent errors (this instance)"
        description="In-memory buffer for the current server instance. Durable error history is in Sentry when configured."
      >
        {snapshot.recentErrors.length === 0 ? (
          <p className="text-sm text-ink-muted">
            No errors recorded on this instance since it started.
          </p>
        ) : (
          <ul className="space-y-2">
            {snapshot.recentErrors.map((entry, index) => (
              <li
                key={`${entry.at}-${index}`}
                className="rounded-lg border border-border p-3 text-sm"
              >
                <p className="font-medium text-ink">{entry.message}</p>
                <p className="mt-1 text-xs text-ink-muted">
                  {formatDateTime(entry.at)}
                  {entry.route ? ` · ${entry.route}` : ""}
                  {entry.requestId ? ` · ${entry.requestId}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Recent slow queries (this instance)"
        description="Queries slower than SLOW_QUERY_MS on the current server instance."
      >
        {snapshot.recentSlowQueries.length === 0 ? (
          <p className="text-sm text-ink-muted">
            No slow queries recorded on this instance since it started.
          </p>
        ) : (
          <ul className="space-y-2">
            {snapshot.recentSlowQueries.map((entry, index) => (
              <li
                key={`${entry.at}-${index}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
              >
                <span className="font-medium text-ink">{entry.label}</span>
                <span className="text-xs text-ink-muted">
                  {entry.durationMs} ms · {formatDateTime(entry.at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <p className="text-xs text-ink-muted">
        BuildTrail {APP_VERSION} · Snapshot generated{" "}
        {formatDateTime(snapshot.generatedAt)}
      </p>
    </div>
  );
}
