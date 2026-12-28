import Link from "next/link";
import DashboardFreshness from "@/components/dashboard-freshness";
import HubFilterForm from "@/components/hub-filter-form";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  buttonSecondary,
} from "@/components/ui";
import { getLeaderboards } from "@/db/services/hub";
import {
  listCampaignOptions,
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import { formatNumber } from "@/lib/format";
import { canExportData } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";
import {
  resolveHubFilters,
  searchParamsToQuery,
  searchParamsToRecord,
} from "@/lib/server/hub-filters";

export const dynamic = "force-dynamic";

function formatValue(value: number, unit: "count" | "percent" | "score") {
  if (unit === "percent") return `${value}%`;
  if (unit === "score") return value.toFixed(1);
  return formatNumber(value);
}

function formatDelta(delta: number | null, unit: "count" | "percent" | "score") {
  if (delta === null) return "-";
  const sign = delta > 0 ? "+" : "";
  if (unit === "percent") return `${sign}${delta}%`;
  if (unit === "score") return `${sign}${delta.toFixed(1)}`;
  return `${sign}${formatNumber(delta)}`;
}

export default async function LeaderboardsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Leaderboards" />
    );
  }

  const params = await searchParams;
  const { dateRange, filters } = resolveHubFilters({
    organisationId: membership.organisationId,
    params: searchParamsToRecord(params),
    defaultPreset: "last_90",
  });

  const [result, states, cities, colleges, campaigns] = await Promise.all([
    getLeaderboards(filters),
    listStates(),
    listCities(),
    listColleges(),
    listCampaignOptions(membership.organisationId),
  ]);
  const exportQuery = searchParamsToQuery(params);
  const exportHref = `/api/organisations/${membership.organisationId}/export/csv?dataset=leaderboards${exportQuery.replace(/^\?/, "&")}`;

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Leaderboards"
        description={`${membership.organisationName} · ${dateRange.label}. Each board shows its own provenance and sample size. Missing telemetry is shown as not connected, never as zero.`}
        actions={
          <span className="flex flex-wrap items-center gap-2">
            {canExportData(membership.role) ? (
              <a href={exportHref} className={buttonSecondary}>
                Export CSV
              </a>
            ) : null}
            <Link
              href="/app/settings"
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              Score settings
            </Link>
          </span>
        }
      />

      <HubFilterForm
        action="/app/leaderboards"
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

      <p className="text-sm text-muted">
        Active score configuration:{" "}
        <span className="font-medium text-ink">
          {result.scoreConfig.name}
        </span>{" "}
        ({result.scoreConfig.rubricVersion}). API telemetry:{" "}
        <span className="font-medium text-ink">
          {result.telemetryConnected ? "connected" : "not connected"}
        </span>
        .
      </p>

      <DashboardFreshness
        updatedAt={new Date()}
        refreshHref={`/app/leaderboards${searchParamsToQuery(params)}`}
      />

      <div className="space-y-6">
        {result.leaderboards.map((board) => (
          <SectionCard
            key={board.key}
            title={board.title}
            description={board.description}
            actions={
              <ProvenanceBadge
                label={board.available ? "Available" : "Not connected"}
                tone={board.available ? "green" : "amber"}
              />
            }
          >
            {!board.available ? (
              <EmptyState
                title="Not available in this period"
                description={
                  board.unavailableReason ??
                  "This board needs more evidence before it can be shown."
                }
              />
            ) : board.rows.length === 0 ? (
              <EmptyState
                title="No ambassadors in this filter"
                description="Invite ambassadors or adjust the filters."
                action={
                  <Link href="/app/ambassadors" className={buttonSecondary}>
                    Invite ambassadors
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">{board.title}</caption>
                  <thead>
                    <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                      <th scope="col" className="py-2 pr-4 font-medium">Rank</th>
                      <th scope="col" className="py-2 pr-4 font-medium">Ambassador</th>
                      <th scope="col" className="py-2 pr-4 font-medium">Location</th>
                      <th scope="col" className="py-2 pr-4 text-right font-medium">
                        Value
                      </th>
                      <th scope="col" className="py-2 pr-4 text-right font-medium">
                        Change
                      </th>
                      <th scope="col" className="py-2 pr-4 text-right font-medium">
                        Sample
                      </th>
                      <th scope="col" className="py-2 font-medium">Provenance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {board.rows.slice(0, 10).map((row) => (
                      <tr
                        key={row.ambassadorId}
                        className="border-b border-line"
                      >
                        <td className="py-2 pr-4 tabular-nums text-muted">
                          {row.rank}
                        </td>
                        <td className="py-2 pr-4 font-medium text-ink">
                          <Link
                            href={`/app/ambassadors/${row.ambassadorId}`}
                            className="underline decoration-line underline-offset-2 hover:decoration-ink"
                          >
                            {row.displayName}
                          </Link>
                        </td>
                        <td className="py-2 pr-4 text-muted">
                          {[row.cityName, row.stateName]
                            .filter(Boolean)
                            .join(", ") || "Not provided"}
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums text-ink">
                          {formatValue(row.value, board.unit)}
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums text-muted">
                          {formatDelta(row.delta, board.unit)}
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums text-muted">
                          {row.sampleSize ?? "-"}
                        </td>
                        <td className="py-2">
                          <ProvenanceBadge
                            label={row.provenance.replaceAll("_", " ")}
                            tone={
                              row.provenance === "verified"
                                ? "green"
                                : row.provenance === "observed"
                                  ? "blue"
                                  : row.provenance === "not_connected"
                                    ? "amber"
                                    : "neutral"
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        ))}
      </div>
    </div>
  );
}
