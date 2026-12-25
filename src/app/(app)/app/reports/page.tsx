import Link from "next/link";
import CopyWeeklyReport from "@/components/copy-weekly-report";
import CoworkDraftButton from "@/components/cowork-draft-button";
import {
  EmptyState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
} from "@/components/ui";
import { getHubOverview, getRetentionCohorts } from "@/db/services/hub";
import { buildCoworkPrompt, buildWeeklyReport } from "@/lib/cowork";
import { formatNumber, formatPercent } from "@/lib/format";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">Reports</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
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
          <Link
            href="/app/integrations/cowork"
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
          >
            CoWork setup
          </Link>
        }
      />

      <SectionCard
        title="Draft with your CoWork agent"
        description="Run your connected CoWork agent on this week's grounded JSON. The agent only drafts; a person reviews and publishes."
      >
        <CoworkDraftButton organisationId={membership.organisationId} />
      </SectionCard>

      <SectionCard
        title="Send this to CoWork"
        description="Copy the prompt and paste it into your CoWork weekly report agent. The prompt includes the JSON data and tells the agent not to invent numbers."
      >
        <CopyWeeklyReport prompt={prompt} json={json} />
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-neutral-700">
          <li>
            Open{" "}
            <a
              href="https://indus.sarvam.ai/indus"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
            >
              Sarvam CoWork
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
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Ambassador</th>
                  <th className="py-2 pr-4 text-right font-medium">Score</th>
                  <th className="py-2 pr-4 text-right font-medium">Events</th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Registrations
                  </th>
                  <th className="py-2 text-right font-medium">Attendance</th>
                </tr>
              </thead>
              <tbody>
                {report.topAmbassadors.map((ambassador) => (
                  <tr
                    key={ambassador.displayName}
                    className="border-b border-neutral-100"
                  >
                    <td className="py-2 pr-4 font-medium text-neutral-900">
                      {ambassador.displayName}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-900">
                      {ambassador.score.toFixed(1)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {formatNumber(ambassador.events)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {formatNumber(ambassador.registrations)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-neutral-700">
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
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Window</th>
                  <th className="py-2 pr-4 text-right font-medium">Cohort</th>
                  <th className="py-2 pr-4 text-right font-medium">Retained</th>
                  <th className="py-2 pr-4 text-right font-medium">Rate</th>
                  <th className="py-2 text-right font-medium">Incomplete</th>
                </tr>
              </thead>
              <tbody>
                {retention.cohorts.map((cohort) => (
                  <tr
                    key={cohort.windowDays}
                    className="border-b border-neutral-100"
                  >
                    <td className="py-2 pr-4 text-neutral-900">
                      {cohort.windowDays} days
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {formatNumber(cohort.cohortSize)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {formatNumber(cohort.retained)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {formatPercent(cohort.retentionRate)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-neutral-600">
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
        <pre className="max-h-96 overflow-auto rounded-md bg-neutral-950 p-4 text-xs text-neutral-100">
          {json}
        </pre>
      </SectionCard>
    </div>
  );
}
