import PrintReportToolbar from "@/components/print-report-button";
import { NoOrganisationState } from "@/components/ui";
import { getHubOverview, getRetentionCohorts } from "@/db/services/hub";
import { getCampaignQualityLab } from "@/db/services/quality-lab";
import { formatDate, formatDateTime } from "@/lib/format";
import { buildPrintReportModel } from "@/lib/print-report";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const PROVENANCE_LABEL: Record<string, string> = {
  observed: "Observed",
  verified: "Verified",
  derived: "Derived",
  not_connected: "Not connected",
};

const PROVENANCE_CLASS: Record<string, string> = {
  observed: "border-border bg-page text-ink-muted",
  verified: "border-emerald-200 bg-emerald-50 text-emerald-700",
  derived: "border-indigo-200 bg-indigo-50 text-indigo-700",
  not_connected: "border-amber-200 bg-amber-50 text-amber-700",
};

/**
 * Print-friendly weekly report. It uses the same stored data as the reports
 * page and relies on the browser print dialog to save a PDF, so no PDF
 * dependency is needed.
 */
export default async function PrintReportPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Print report" />;
  }

  const to = new Date();
  const from = new Date(to.getTime() - 7 * 86_400_000);
  const [overview, retention, lab] = await Promise.all([
    getHubOverview({ organisationId: membership.organisationId, from, to }),
    getRetentionCohorts({ organisationId: membership.organisationId, from, to }),
    getCampaignQualityLab({
      organisationId: membership.organisationId,
      from,
      to,
    }),
  ]);

  const model = buildPrintReportModel({
    totals: overview.metrics.totals,
    telemetryConnected: overview.metrics.telemetryConnected,
    retention,
    lab,
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PrintReportToolbar />

      <article className="print-report rounded-2xl border border-border bg-surface p-8 shadow-card">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink pb-5">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex size-11 items-center justify-center rounded-xl bg-brand text-base font-bold tracking-tight text-white"
            >
              BT
            </span>
            <div>
              <p className="text-lg font-bold tracking-tight text-ink">
                BuildTrail
              </p>
              <p className="text-xs text-ink-muted">
                Evidence-backed developer programme analytics
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-block rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold tracking-wide text-amber-700 uppercase">
              Weekly report
            </span>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
              Weekly DevRel Report
            </h1>
            <p className="text-xs text-ink-muted">
              {membership.organisationName} · {formatDate(from)} to{" "}
              {formatDate(to)}
            </p>
            <p className="text-xs text-ink-muted">
              Generated {formatDateTime(to)}
            </p>
          </div>
        </header>

        <section className="mt-6">
          <h2 className="text-xs font-bold tracking-wider text-ink-muted uppercase">
            Developer outcomes
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {model.metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-border bg-surface p-3"
              >
                <p className="text-[10px] font-bold tracking-wide text-ink-muted uppercase">
                  {metric.label}
                </p>
                <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-ink">
                  {metric.value}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  {metric.detail}
                </p>
                <span
                  className={`mt-2 inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${PROVENANCE_CLASS[metric.provenance]}`}
                >
                  {PROVENANCE_LABEL[metric.provenance]}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-7 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-bold tracking-wider text-ink-muted uppercase">
              Developer outcome funnel
            </h2>
            <div className="mt-3 space-y-2.5">
              {model.funnel.map((row) => (
                <div key={row.label}>
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="text-ink">{row.label}</span>
                    <strong className="tabular-nums text-ink">{row.value}</strong>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-page">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-bold tracking-wider text-ink-muted uppercase">
              Retention cohorts
            </h2>
            {model.retention.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                API telemetry is not connected. Retention is shown as not
                connected, not zero.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {model.retention.map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between gap-2 text-xs">
                      <span className="text-ink">{row.label}</span>
                      <strong className="tabular-nums text-ink">
                        {row.value}
                      </strong>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-page">
                      <div
                        className="h-full rounded-full bg-chart"
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                    {row.note ? (
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {row.note}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="mt-7">
          <h2 className="text-xs font-bold tracking-wider text-ink-muted uppercase">
            Campaign comparison
          </h2>
          {model.campaigns.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">
              No campaigns in this window.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <caption className="sr-only">Campaign comparison</caption>
                <thead>
                  <tr className="border-b border-border text-[10px] tracking-wide text-ink-muted uppercase">
                    <th scope="col" className="py-2 pr-3 text-left font-semibold">
                      Campaign
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">
                      Acquired
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">
                      Activated
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">
                      Verified builders
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">
                      Retention
                    </th>
                    <th scope="col" className="py-2 text-right font-semibold">
                      Cost per activated
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {model.campaigns.map((campaign) => (
                    <tr key={campaign.name} className="border-b border-line">
                      <td className="py-2 pr-3 font-semibold text-ink">
                        {campaign.name}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums text-ink">
                        {campaign.acquired}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums text-ink">
                        {campaign.activated}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums text-ink">
                        {campaign.verifiedBuilders}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums text-ink">
                        {campaign.retention}
                      </td>
                      <td className="py-2 text-right tabular-nums text-ink">
                        {campaign.costPerActivated}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-2 text-[11px] text-ink-muted">
            {lab.comparabilityNote}
          </p>
        </section>

        <section className="mt-7 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-bold tracking-wider text-ink-muted uppercase">
              Top sources
            </h2>
            {model.sources.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                No source activity in this window.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {model.sources.map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between gap-2 text-xs">
                      <span className="text-ink">{row.label}</span>
                      <strong className="tabular-nums text-ink">
                        {row.value}
                      </strong>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-page">
                      <div
                        className="h-full rounded-full bg-brand"
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-xs font-bold tracking-wider text-ink-muted uppercase">
              Provenance and caveats
            </h2>
            <div className="mt-3 rounded-xl border border-border bg-page p-4">
              <ul className="list-disc space-y-1 pl-4 text-xs text-ink-muted">
                {model.caveats.map((caveat) => (
                  <li key={caveat}>{caveat}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <footer className="mt-8 flex flex-wrap justify-between gap-2 border-t border-border pt-3 text-[11px] text-ink-muted">
          <span>BuildTrail · Evidence-backed developer programme analytics</span>
          <span>Generated from stored workspace records</span>
        </footer>
      </article>
    </div>
  );
}
