import Link from "next/link";
import CopyWeeklyReport from "@/components/copy-weekly-report";
import CoworkDraftButton from "@/components/cowork-draft-button";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  buttonSecondary,
} from "@/components/ui";
import { getHubOverview, getRetentionCohorts } from "@/db/services/hub";
import { buildCoworkPrompt, buildWeeklyReport } from "@/lib/cowork";
import { formatNumber, formatPercent } from "@/lib/format";
import { canExportData } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Reports" />
    );
  }

  const to = new Date();
  const from = new Date(to.getTime() - 7 * 86_400_000);
  const [overview, retention] = await Promise.all([
    getHubOverview({
      organisationId: membership.organisationId,
      from,
      to,
    }),
    getRetentionCohorts({
      organisationId: membership.organisationId,
      from,
      to,
    }),
  ]);

  const report = buildWeeklyReport({
    organisationName: membership.organisationName,
    period: {
      from: from.toISOString(),
      to: to.toISOString(),
      label: "Last 7 days",
    },
    totals: overview.metrics.totals,
    telemetryConnected: overview.metrics.telemetryConnected,
    topAmbassadors: overview.topAmbassadors.map((ambassador) => ({
      displayName: ambassador.displayName,
      score: ambassador.score,
      evidenceCoverage: ambassador.evidenceCoverage,
      events: ambassador.events,
      registrations: ambassador.registrations,
      attendance: ambassador.attendance,
      verifiedApiActivations: ambassador.verifiedApiActivations,
    })),
    retention,
  });
  const prompt = buildCoworkPrompt(report);
  const json = JSON.stringify(report, null, 2);
  const totals = overview.metrics.totals;
  const telemetryConnected = overview.metrics.telemetryConnected;

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Weekly report"
        description={`${membership.organisationName} · Last 7 days. Export grounded data and let a Sarvam CoWork agent draft the report for a human to review.`}
        actions={
          <span className="flex flex-wrap items-center gap-2">
            <Link
              href="/app/reports/print"
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              Download PDF
            </Link>
            <Link
              href="/app/integrations/cowork"
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              CoWork setup
            </Link>
          </span>
        }
      />

      {canExportData(membership.role) ? (
        <SectionCard
          title="Draft with your CoWork agent"
          description="Run your connected CoWork agent on this week's grounded JSON. The agent only drafts; a person reviews and publishes."
        >
          <CoworkDraftButton organisationId={membership.organisationId} />
        </SectionCard>
      ) : null}

      <SectionCard
        title="Send this to CoWork"
        description="Copy the prompt and paste it into your CoWork weekly report agent. The prompt includes the JSON data and tells the agent not to invent numbers."
      >
        <CopyWeeklyReport prompt={prompt} json={json} />
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-ink">
          <li>
            Open{" "}
            <a
              href="https://indus.sarvam.ai/indus"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-ink underline decoration-border-strong underline-offset-2 hover:decoration-ink"
            >
              Sarvam CoWork
              <span className="sr-only"> (opens in a new tab)</span>
            </a>{" "}
            and open your weekly report agent.
          </li>
          <li>Paste the copied prompt and send it.</li>
          <li>Review the draft. CoWork only drafts; a person decides what to publish.</li>
          <li>
            To run it every week, add a Scheduled Task in CoWork that points at
            the agent.
          </li>
        </ol>
      </SectionCard>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Events" value={formatNumber(totals.events)} />
        <StatCard
          label="Unique registrations"
          value={formatNumber(totals.uniqueRegistrations)}
        />
        <StatCard label="Attendance" value={formatNumber(totals.attendance)} />
        <StatCard
          label="Attendance conversion"
          value={formatPercent(totals.attendanceConversion)}
        />
        <StatCard
          label="Verified API activations"
          value={
            telemetryConnected
              ? formatNumber(totals.verifiedApiActivations)
              : "Not connected"
          }
        />
      </section>

      <SectionCard
        title="Top ambassadors in this window"
        description="Included in the JSON data above."
      >
        {report.topAmbassadors.length === 0 ? (
          <EmptyState
            title="No ambassador activity in the last 7 days"
            description="The report will say so instead of showing zeros for missing telemetry."
            action={
              <Link href="/app/analytics" className={buttonSecondary}>
                Open analytics
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Top ambassadors in this window</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Ambassador</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Score</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Registrations
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">Attendance</th>
                </tr>
              </thead>
              <tbody>
                {report.topAmbassadors.map((ambassador) => (
                  <tr
                    key={ambassador.displayName}
                    className="border-b border-line"
                  >
                    <td className="py-2 pr-4 font-medium text-ink">
                      {ambassador.displayName}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {ambassador.score.toFixed(1)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(ambassador.events)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(ambassador.registrations)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-ink">
                      {formatNumber(ambassador.attendance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Retention in this window"
        description="Included in the JSON data above."
        actions={
          <ProvenanceBadge
            label={retention.connected ? "Verified telemetry" : "Not connected"}
            tone={retention.connected ? "green" : "amber"}
          />
        }
      >
        {!retention.connected ? (
          <EmptyState
            title="API telemetry is not connected"
            description="Retention is shown as not connected, not zero."
            action={
              <Link href="/app/integrations" className={buttonSecondary}>
                Connect an integration
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Retention in this window</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Window</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Cohort</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Retained</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Rate</th>
                  <th scope="col" className="py-2 text-right font-medium">Incomplete</th>
                </tr>
              </thead>
              <tbody>
                {retention.cohorts.map((cohort) => (
                  <tr
                    key={cohort.windowDays}
                    className="border-b border-line"
                  >
                    <td className="py-2 pr-4 text-ink">
                      {cohort.windowDays} days
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(cohort.cohortSize)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(cohort.retained)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatPercent(cohort.retentionRate)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-ink-muted">
                      {formatNumber(cohort.incomplete)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Report JSON"
        description="The exact data sent to CoWork. Also available from GET /api/reports/weekly."
      >
        <pre className="max-h-96 overflow-auto rounded-xl bg-ink p-4 text-xs text-surface">
          {json}
        </pre>
      </SectionCard>
    </div>
  );
}
