import Link from "next/link";
import { getEventTypePerformance } from "@/db/services/events";
import {
  listCampaignOptions,
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
} from "@/components/ui";
import { eventTypeLabel } from "@/lib/events";
import { formatNumber, formatPercent } from "@/lib/format";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const SORT_OPTIONS = [
  { value: "events", label: "Number of events" },
  { value: "attendance_conversion", label: "Attendance conversion" },
  { value: "verified_activations", label: "Verified API activations" },
  { value: "verified_projects", label: "Verified projects" },
  { value: "repeat_participants", label: "Repeat participants" },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]["value"];

function parseDateBoundary(value: string | undefined, endOfDay: boolean) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const suffix = endOfDay ? "T23:59:59.999+05:30" : "T00:00:00+05:30";
  const date = new Date(`${value}${suffix}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export default async function EventPerformancePage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    stateId?: string;
    cityId?: string;
    collegeId?: string;
    campaignId?: string;
    sort?: string;
  }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Event type performance" />
    );
  }

  const params = await searchParams;
  const from = typeof params.from === "string" ? params.from : "";
  const to = typeof params.to === "string" ? params.to : "";
  const stateId =
    typeof params.stateId === "string" && params.stateId.length > 0
      ? params.stateId
      : null;
  const cityId =
    typeof params.cityId === "string" && params.cityId.length > 0
      ? params.cityId
      : null;
  const collegeId =
    typeof params.collegeId === "string" && params.collegeId.length > 0
      ? params.collegeId
      : null;
  const campaignId =
    typeof params.campaignId === "string" && params.campaignId.length > 0
      ? params.campaignId
      : null;
  const sort: SortValue =
    SORT_OPTIONS.find((option) => option.value === params.sort)?.value ??
    "events";

  const [rows, states, cities, colleges, campaigns] = await Promise.all([
    getEventTypePerformance({
      organisationId: membership.organisationId,
      from: parseDateBoundary(from, false),
      to: parseDateBoundary(to, true),
      stateId,
      cityId,
      collegeId,
      campaignId,
    }),
    listStates(),
    listCities(),
    listColleges(),
    listCampaignOptions(membership.organisationId),
  ]);

  const sorted = [...rows].sort((a, b) => {
    switch (sort) {
      case "attendance_conversion":
        return (
          (b.attendanceConversion ?? -1) - (a.attendanceConversion ?? -1)
        );
      case "verified_activations":
        return b.verifiedApiActivations - a.verifiedApiActivations;
      case "verified_projects":
        return b.verifiedProjects - a.verifiedProjects;
      case "repeat_participants":
        return b.repeatParticipants - a.repeatParticipants;
      default:
        return b.events - a.events;
    }
  });

  const cityOptions = stateId
    ? cities.filter((city) => city.stateId === stateId)
    : cities;
  const collegeOptions = colleges.filter((college) => {
    if (cityId) return college.cityId === cityId;
    if (stateId) return college.stateId === stateId;
    return true;
  });

  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <Link
          href="/app/events"
          className="text-sm text-muted underline decoration-line underline-offset-2 hover:text-ink"
        >
          Back to events
        </Link>
      </div>

      <PageHeader
        title="Event type performance"
        description="Compare event formats by registrations, attendance, conversion and verified outcomes. Only approved and completed events count; draft, rejected and cancelled events are excluded."
      />

      <SectionCard title="Filters">
        <form
          action="/app/events/performance"
          method="get"
          className="flex flex-wrap items-end gap-3"
        >
          <div>
            <label
              htmlFor="perf-from"
              className="block text-xs font-medium text-ink"
            >
              From (IST)
            </label>
            <input
              id="perf-from"
              name="from"
              type="date"
              defaultValue={from}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            />
          </div>
          <div>
            <label
              htmlFor="perf-to"
              className="block text-xs font-medium text-ink"
            >
              To (IST)
            </label>
            <input
              id="perf-to"
              name="to"
              type="date"
              defaultValue={to}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            />
          </div>
          <div>
            <label
              htmlFor="perf-state"
              className="block text-xs font-medium text-ink"
            >
              State / UT
            </label>
            <select
              id="perf-state"
              name="stateId"
              defaultValue={stateId ?? ""}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            >
              <option value="">All</option>
              {states.map((state) => (
                <option key={state.id} value={state.id}>
                  {state.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="perf-city"
              className="block text-xs font-medium text-ink"
            >
              City
            </label>
            <select
              id="perf-city"
              name="cityId"
              defaultValue={cityId ?? ""}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            >
              <option value="">All</option>
              {cityOptions.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="perf-college"
              className="block text-xs font-medium text-ink"
            >
              College
            </label>
            <select
              id="perf-college"
              name="collegeId"
              defaultValue={collegeId ?? ""}
              className="mt-1 max-w-56 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            >
              <option value="">All</option>
              {collegeOptions.map((college) => (
                <option key={college.id} value={college.id}>
                  {college.name}
                </option>
              ))}
            </select>
          </div>
          {campaigns.length > 0 ? (
            <div>
              <label
                htmlFor="perf-campaign"
                className="block text-xs font-medium text-ink"
              >
                Campaign
              </label>
              <select
                id="perf-campaign"
                name="campaignId"
                defaultValue={campaignId ?? ""}
                className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
              >
                <option value="">All</option>
                {campaigns.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>
                    {campaign.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label
              htmlFor="perf-sort"
              className="block text-xs font-medium text-ink"
            >
              Quality view
            </label>
            <select
              id="perf-sort"
              name="sort"
              defaultValue={sort}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand"
          >
            Apply
          </button>
        </form>
      </SectionCard>

      <SectionCard
        title="Performance matrix"
        description="Rates show numerator and denominator. Verified API activations come only from verified integration or admin events; claimed activations from reports are shown separately."
      >
        {sorted.length === 0 ? (
          <EmptyState
            title="No official events in this range"
            description="Approve or complete an event, then record registrations and attendance to see the matrix."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Event type</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Regs (total / unique)
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Attendance
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Conversion
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    New developers
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Verified activations
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Claimed activations
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Projects (verified / submitted)
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Repeat participants
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Avg regs / event
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Avg attendance / event
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Avg verified activations / event
                  </th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((row) => (
                  <tr
                    key={row.eventType}
                    className="border-b border-line align-top"
                  >
                    <td className="py-3 pr-4 font-medium text-ink">
                      {eventTypeLabel(row.eventType)}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.events}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.totalRegistrations} / {row.uniqueRegistrations}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.attendance}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {formatPercent(row.attendanceConversion)}
                      {row.attendanceConversion !== null ? (
                        <span className="block text-[11px] text-muted">
                          {row.attendance} / {row.uniqueRegistrations}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.newDevelopers}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.verifiedApiActivations}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-muted">
                      {row.reportedActivatedDevelopers}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.verifiedProjects} / {row.projectSubmissions}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.repeatParticipants}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(
                        Math.round(row.avgRegistrationsPerEvent * 10) / 10,
                      )}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(
                        Math.round(row.avgAttendancePerEvent * 10) / 10,
                      )}
                    </td>
                    <td className="py-3 text-right tabular-nums text-ink">
                      {formatNumber(
                        Math.round(
                          row.avgVerifiedActivationsPerEvent * 10,
                        ) / 10,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <ProvenanceBadge label="Verified activations: integration or admin verified" tone="green" />
          <ProvenanceBadge label="Claimed activations: participant reported, not verified" tone="amber" />
          <ProvenanceBadge label="Missing telemetry is not shown as zero" />
        </div>
      </SectionCard>

      {sorted.length > 0 ? (
        <SectionCard
          title="Monthly trend by event type"
          description="Calendar months in Asia/Kolkata. Only approved and completed events count."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Event type</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Month</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Registrations
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">Attendance</th>
                </tr>
              </thead>
              <tbody>
                {sorted.flatMap((row) =>
                  row.monthlyTrend.length === 0
                    ? [
                        <tr
                          key={`${row.eventType}-none`}
                          className="border-b border-line"
                        >
                          <td className="py-2 pr-4 text-ink">
                            {eventTypeLabel(row.eventType)}
                          </td>
                          <td className="py-2 pr-4 text-muted">
                            No dated events
                          </td>
                          <td className="py-2 pr-4 text-right text-muted">
                            -
                          </td>
                          <td className="py-2 pr-4 text-right text-muted">
                            -
                          </td>
                          <td className="py-2 text-right text-muted">
                            -
                          </td>
                        </tr>,
                      ]
                    : row.monthlyTrend.map((month) => (
                        <tr
                          key={`${row.eventType}-${month.month}`}
                          className="border-b border-line"
                        >
                          <td className="py-2 pr-4 text-ink">
                            {eventTypeLabel(row.eventType)}
                          </td>
                          <td className="py-2 pr-4 tabular-nums text-muted">
                            {month.month}
                          </td>
                          <td className="py-2 pr-4 text-right tabular-nums text-ink">
                            {month.events}
                          </td>
                          <td className="py-2 pr-4 text-right tabular-nums text-ink">
                            {month.registrations}
                          </td>
                          <td className="py-2 text-right tabular-nums text-ink">
                            {month.attendance}
                          </td>
                        </tr>
                      )),
                )}
              </tbody>
            </table>
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}
