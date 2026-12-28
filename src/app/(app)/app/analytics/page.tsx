import Link from "next/link";
import DashboardFreshness from "@/components/dashboard-freshness";
import HubFilterForm from "@/components/hub-filter-form";
import MonthlyTrendChart from "@/components/monthly-trend-chart-lazy";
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
import { countProductEvents } from "@/db/services/telemetry";
import {
  listCampaignOptions,
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import { formatNumber, formatPercent } from "@/lib/format";
import { blueprintSummary } from "@/lib/activation-blueprint";
import { canExportData } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";
import {
  resolveHubFilters,
  searchParamsToQuery,
  searchParamsToRecord,
} from "@/lib/server/hub-filters";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Analytics" />
    );
  }

  const params = await searchParams;
  const { dateRange, filters } = resolveHubFilters({
    organisationId: membership.organisationId,
    params: searchParamsToRecord(params),
    defaultPreset: "last_90",
  });

  const [overview, retention, productEvents, states, cities, colleges, campaigns] =
    await Promise.all([
      getHubOverview(filters),
      getRetentionCohorts({
        organisationId: membership.organisationId,
        from: filters.from,
        to: filters.to,
      }),
      countProductEvents({
        organisationId: membership.organisationId,
        from: filters.from,
        to: filters.to,
        campaignId: filters.campaignId,
      }),
      listStates(),
      listCities(),
      listColleges(),
      listCampaignOptions(membership.organisationId),
    ]);

  const totals = overview.metrics.totals;
  const telemetryConnected = overview.metrics.telemetryConnected;
  const exportQuery = searchParamsToQuery(params);
  const exportHref = `/api/organisations/${membership.organisationId}/export/csv?dataset=weekly-report${exportQuery.replace(/^\?/, "&")}`;

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Analytics"
        description={`${membership.organisationName} · ${dateRange.label}. Every number comes from stored records. Missing telemetry is shown as not connected, never zero.`}
        actions={
          <span className="flex flex-wrap items-center gap-2">
            {canExportData(membership.role) ? (
              <a href={exportHref} className={buttonSecondary}>
                Export CSV
              </a>
            ) : null}
            <Link
              href="/app/reports"
              className="inline-flex min-h-11 items-center rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand"
            >
              Weekly report
            </Link>
          </span>
        }
      />

      <p className="text-sm text-ink-muted">
        Activation blueprint:{" "}
        <Link
          href="/app/settings/activation"
          className="font-medium text-indigo underline underline-offset-2"
        >
          {overview.activationBlueprint.name}
        </Link>{" "}
        · {blueprintSummary(overview.activationBlueprint)}
      </p>

      <DashboardFreshness
        updatedAt={new Date()}
        refreshHref={`/app/analytics${searchParamsToQuery(params)}`}
      />

      <HubFilterForm
        action="/app/analytics"
        dateRange={dateRange}
        states={states}
        cities={cities}
        colleges={colleges}
        campaigns={campaigns}
        selected={{
          stateId: filters.stateId,
          cityId: filters.cityId,
          collegeId: filters.collegeId,
          eventType: filters.eventType,
          campaignId: filters.campaignId,
        }}
      />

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

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Product usage
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard
            label="API keys created"
            value={
              productEvents.connected
                ? formatNumber(productEvents.apiKeysCreated)
                : "Not connected"
            }
            hint={
              productEvents.connected
                ? "Verified integration events only"
                : "Connect an integration to observe product events"
            }
          />
          <StatCard
            label="API calls succeeded"
            value={
              productEvents.connected
                ? formatNumber(productEvents.apiCallsSucceeded)
                : "Not connected"
            }
            hint={
              productEvents.connected
                ? "First and subsequent successful calls"
                : "Connect an integration to observe API calls"
            }
          />
          <StatCard
            label="API calls failed"
            value={
              productEvents.connected
                ? formatNumber(productEvents.apiCallsFailed)
                : "Not connected"
            }
            hint={
              productEvents.connected
                ? "Verified integration events only"
                : "Connect an integration to observe API calls"
            }
          />
        </div>
      </section>

      <SectionCard
        title="Monthly performance"
        description={`Calendar months in Asia/Kolkata · ${dateRange.label}.`}
      >
        <MonthlyTrendChart data={overview.metrics.monthly} />
      </SectionCard>

      <SectionCard
        title="Quarterly performance"
        description="Quarter totals in Asia/Kolkata."
      >
        {overview.metrics.quarterly.length === 0 ? (
          <EmptyState
            title="No quarterly data"
            description="Add events and registrations to see quarterly totals."
            action={
              <Link href="/app/events" className={buttonSecondary}>
                Open events
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Quarterly performance</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Quarter</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Registrations
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Attendance</th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Verified activations
                  </th>
                </tr>
              </thead>
              <tbody>
                {overview.metrics.quarterly.map((row) => (
                  <tr key={row.quarter} className="border-b border-line">
                    <td className="py-2 pr-4 tabular-nums text-ink">
                      {row.quarter}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.events)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.registrations)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.attendance)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-ink">
                      {telemetryConnected
                        ? formatNumber(row.verifiedActivations)
                        : "Not connected"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Retention cohorts"
        description="Developers with a verified first API call, checked for later verified API usage. Incomplete observation windows are counted separately and never treated as inactivity."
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
            description="Connect a verified integration to observe retention. Retention is not shown as zero."
            action={
              <Link href="/app/integrations" className={buttonSecondary}>
                Connect an integration
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Retention cohorts</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Window</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Cohort</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Retained</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Rate</th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Incomplete window
                  </th>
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
        title="Ambassador status changes"
        description="Every status change is manual, evidence-based and audit-logged."
      >
        {overview.metrics.statusChanges.length === 0 ? (
          <EmptyState
            title="No status changes"
            description="Status changes appear here by month."
            action={
              <Link href="/app/ambassadors" className={buttonSecondary}>
                Open ambassadors
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Ambassador status changes</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Month</th>
                  <th scope="col" className="py-2 text-right font-medium">Changes</th>
                </tr>
              </thead>
              <tbody>
                {overview.metrics.statusChanges.map((row) => (
                  <tr key={row.month} className="border-b border-line">
                    <td className="py-2 pr-4 tabular-nums text-ink">
                      {row.month}
                    </td>
                    <td className="py-2 text-right tabular-nums text-ink">
                      {formatNumber(row.count)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
