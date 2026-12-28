import HubFilterForm from "@/components/hub-filter-form";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import { getGeographyExplorer } from "@/db/services/hub";
import {
  listCampaignOptions,
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import { formatNumber } from "@/lib/format";
import {
  heatLevel,
  INDIA_MAP_COLS,
  INDIA_MAP_ROWS,
  INDIA_STATE_TILES,
} from "@/lib/india-map";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";
import {
  resolveHubFilters,
  searchParamsToRecord,
} from "@/lib/server/hub-filters";

export const dynamic = "force-dynamic";

const HEAT_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "border-line bg-surface-subtle text-muted",
  1: "border-warning/25 bg-warning-bg text-warning",
  2: "border-warning/40 bg-warning-bg text-warning",
  3: "border-chart/40 bg-chart-soft text-chart-ink",
  4: "border-chart-ink bg-chart-ink text-on-brand",
};

export default async function GeographyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Geography" />
    );
  }

  const params = await searchParams;
  const { dateRange, filters } = resolveHubFilters({
    organisationId: membership.organisationId,
    params: searchParamsToRecord(params),
    defaultPreset: "last_90",
  });

  const [result, states, cities, colleges, campaigns] = await Promise.all([
    getGeographyExplorer(filters),
    listStates(),
    listCities(),
    listColleges(),
    listCampaignOptions(membership.organisationId),
  ]);

  const geography = result.metrics.geography;
  const stateByCode = new Map(
    geography.states
      .filter((state) => state.stateCode)
      .map((state) => [state.stateCode as string, state]),
  );
  const maxAmbassadors = Math.max(
    0,
    ...geography.states.map((state) => state.ambassadors),
  );

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="India geography"
        description={`${membership.organisationName} · ${dateRange.label}. India only. Location comes from ambassador profiles and event records, never IP addresses.`}
      />

      <HubFilterForm
        action="/app/geography"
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

      <SectionCard
        title="State and UT distribution"
        description="Schematic tile map. Each tile shows the number of ambassadors; colour is a second cue, never the only one."
      >
        <div className="overflow-x-auto">
          <div
            className="grid min-w-[560px] gap-1"
            style={{
              gridTemplateColumns: `repeat(${INDIA_MAP_COLS}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${INDIA_MAP_ROWS}, minmax(0, 1fr))`,
            }}
          >
            {INDIA_STATE_TILES.map((tile) => {
              const stat = stateByCode.get(tile.code);
              const ambassadors = stat?.ambassadors ?? 0;
              const level = heatLevel(ambassadors, maxAmbassadors);
              return (
                <div
                  key={tile.code}
                  title={`${tile.name}: ${ambassadors} ambassador(s), ${stat?.events ?? 0} event(s), ${stat?.registrations ?? 0} registration(s)`}
                  className={`flex min-h-14 flex-col items-center justify-center rounded border px-1 py-1 text-center ${HEAT_CLASSES[level]}`}
                  style={{
                    gridColumn: tile.col + 1,
                    gridRow: tile.row + 1,
                  }}
                >
                  <span className="text-[11px] font-semibold leading-none">
                    {tile.code}
                  </span>
                  <span className="mt-1 text-[10px] leading-none">
                    {ambassadors}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>Ambassadors:</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={level}
              className={`inline-block h-4 w-6 rounded border ${HEAT_CLASSES[level as 0 | 1 | 2 | 3 | 4]}`}
            />
          ))}
          <span>low to high</span>
          <span className="ml-2">
            Location not provided: {geography.unknown.ambassadors} ambassador(s),{" "}
            {geography.unknown.events} event(s).
          </span>
        </div>
      </SectionCard>

      <SectionCard
        title="States and union territories"
        description="Only states with at least one record are listed."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">States and union territories</caption>
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th scope="col" className="py-2 pr-4 font-medium">State / UT</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Ambassadors</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Registrations</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Attendance</th>
                <th scope="col" className="py-2 text-right font-medium">
                  Verified activations
                </th>
              </tr>
            </thead>
            <tbody>
              {geography.states
                .filter((state) => state.stateId !== null)
                .sort((a, b) => b.ambassadors - a.ambassadors || b.events - a.events)
                .map((state) => (
                  <tr
                    key={state.stateId}
                    className="border-b border-line"
                  >
                    <td className="py-2 pr-4 text-ink">
                      {state.stateName}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(state.ambassadors)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(state.events)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(state.registrations)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(state.attendance)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-ink">
                      {result.metrics.telemetryConnected
                        ? formatNumber(state.verifiedActivations)
                        : "Not connected"}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Cities" description="Cities with records in this filter.">
          {geography.cities.length === 0 ? (
            <p className="text-sm text-muted">No city records yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Cities</caption>
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                    <th scope="col" className="py-2 pr-4 font-medium">City</th>
                    <th scope="col" className="py-2 pr-4 font-medium">State</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                    <th scope="col" className="py-2 text-right font-medium">Registrations</th>
                  </tr>
                </thead>
                <tbody>
                  {geography.cities.map((city) => (
                    <tr
                      key={city.cityId ?? city.cityName}
                      className="border-b border-line"
                    >
                      <td className="py-2 pr-4 text-ink">
                        {city.cityName}
                      </td>
                      <td className="py-2 pr-4 text-muted">
                        {city.stateName ?? "-"}
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums text-ink">
                        {formatNumber(city.events)}
                      </td>
                      <td className="py-2 text-right tabular-nums text-ink">
                        {formatNumber(city.registrations)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Colleges"
          description="Colleges with records in this filter."
        >
          {geography.colleges.length === 0 ? (
            <p className="text-sm text-muted">No college records yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Colleges</caption>
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                    <th scope="col" className="py-2 pr-4 font-medium">College</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                    <th scope="col" className="py-2 text-right font-medium">Registrations</th>
                  </tr>
                </thead>
                <tbody>
                  {geography.colleges.map((college) => (
                    <tr
                      key={college.collegeId ?? college.collegeName}
                      className="border-b border-line"
                    >
                      <td className="py-2 pr-4 text-ink">
                        {college.collegeName}
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums text-ink">
                        {formatNumber(college.events)}
                      </td>
                      <td className="py-2 text-right tabular-nums text-ink">
                        {formatNumber(college.registrations)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
