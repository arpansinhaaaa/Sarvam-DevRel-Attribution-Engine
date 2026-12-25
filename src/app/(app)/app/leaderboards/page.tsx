import Link from "next/link";
import HubFilterForm from "@/components/hub-filter-form";
import {
  EmptyState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
} from "@/components/ui";
import { getLeaderboards } from "@/db/services/hub";
import {
  listCampaignOptions,
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import { formatNumber } from "@/lib/format";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";
import {
  resolveHubFilters,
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
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">
          Leaderboards
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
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

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Leaderboards"
        description={`${membership.organisationName} · ${dateRange.label}. Each board shows its own provenance and sample size. Missing telemetry is shown as not connected, never as zero.`}
        actions={
          <Link
            href="/app/settings"
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
          >
            Score settings
          </Link>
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

      <p className="text-sm text-neutral-600">
        Active score configuration:{" "}
        <span className="font-medium text-neutral-900">
          {result.scoreConfig.name}
        </span>{" "}
        ({result.scoreConfig.rubricVersion}). API telemetry:{" "}
        <span className="font-medium text-neutral-900">
          {result.telemetryConnected ? "connected" : "not connected"}
        </span>
        .
      </p>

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
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                      <th className="py-2 pr-4 font-medium">Rank</th>
                      <th className="py-2 pr-4 font-medium">Ambassador</th>
                      <th className="py-2 pr-4 font-medium">Location</th>
                      <th className="py-2 pr-4 text-right font-medium">
                        Value
                      </th>
                      <th className="py-2 pr-4 text-right font-medium">
                        Change
                      </th>
                      <th className="py-2 pr-4 text-right font-medium">
                        Sample
                      </th>
                      <th className="py-2 font-medium">Provenance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {board.rows.slice(0, 10).map((row) => (
                      <tr
                        key={row.ambassadorId}
                        className="border-b border-neutral-100"
                      >
                        <td className="py-2 pr-4 tabular-nums text-neutral-600">
                          {row.rank}
                        </td>
                        <td className="py-2 pr-4 font-medium text-neutral-900">
                          <Link
                            href={`/app/ambassadors/${row.ambassadorId}`}
                            className="underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                          >
                            {row.displayName}
                          </Link>
                        </td>
                        <td className="py-2 pr-4 text-neutral-600">
                          {[row.cityName, row.stateName]
                            .filter(Boolean)
                            .join(", ") || "Not provided"}
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums text-neutral-900">
                          {formatValue(row.value, board.unit)}
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums text-neutral-600">
                          {formatDelta(row.delta, board.unit)}
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums text-neutral-600">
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
