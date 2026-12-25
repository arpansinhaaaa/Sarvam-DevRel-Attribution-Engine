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
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">
          Event type performance
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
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
          className="text-sm text-neutral-600 underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900"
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
              className="block text-xs font-medium text-neutral-700"
            >
              From (IST)
            </label>
            <input
              id="perf-from"
              name="from"
              type="date"
              defaultValue={from}
              className="mt-1 rounded-md border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-900"
            />
          </div>
          <div>
            <label
              htmlFor="perf-to"
              className="block text-xs font-medium text-neutral-700"
            >
              To (IST)
            </label>
            <input
              id="perf-to"
              name="to"
              type="date"
              defaultValue={to}
              className="mt-1 rounded-md border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-900"
            />
          </div>
          <div>
            <label
              htmlFor="perf-state"
              className="block text-xs font-medium text-neutral-700"
            >
              State / UT
            </label>
            <select
              id="perf-state"
              name="stateId"
              defaultValue={stateId ?? ""}
              className="mt-1 rounded-md border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-900"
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
              className="block text-xs font-medium text-neutral-700"
            >
              City
            </label>
            <select
              id="perf-city"
              name="cityId"
              defaultValue={cityId ?? ""}
              className="mt-1 rounded-md border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-900"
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
              className="block text-xs font-medium text-neutral-700"
            >
              College
            </label>
            <select
              id="perf-college"
              name="collegeId"
              defaultValue={collegeId ?? ""}
              className="mt-1 max-w-56 rounded-md border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-900"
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
                className="block text-xs font-medium text-neutral-700"
              >
                Campaign
              </label>
              <select
                id="perf-campaign"
                name="campaignId"
                defaultValue={campaignId ?? ""}
                className="mt-1 rounded-md border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-900"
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
              className="block text-xs font-medium text-neutral-700"
            >
              Quality view
            </label>
            <select
              id="perf-sort"
              name="sort"
              defaultValue={sort}
              className="mt-1 rounded-md border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-900"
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
            className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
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
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Event type</th>
                  <th className="py-2 pr-4 text-right font-medium">Events</th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Regs (total / unique)
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Attendance
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Conversion
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">
                    New developers
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Verified activations
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Claimed activations
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Projects (verified / submitted)
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Repeat participants
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Avg regs / event
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Avg attendance / event
                  </th>
                  <th className="py-2 text-right font-medium">
                    Avg verified activations / event
                  </th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((row) => (
                  <tr
                    key={row.eventType}
                    className="border-b border-neutral-100 align-top"
                  >
                    <td className="py-3 pr-4 font-medium text-neutral-900">
                      {eventTypeLabel(row.eventType)}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.events}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.totalRegistrations} / {row.uniqueRegistrations}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.attendance}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {formatPercent(row.attendanceConversion)}
                      {row.attendanceConversion !== null ? (
                        <span className="block text-[11px] text-neutral-500">
                          {row.attendance} / {row.uniqueRegistrations}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.newDevelopers}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.verifiedApiActivations}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-500">
                      {row.reportedActivatedDevelopers}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.verifiedProjects} / {row.projectSubmissions}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.repeatParticipants}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {formatNumber(
                        Math.round(row.avgRegistrationsPerEvent * 10) / 10,
                      )}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {formatNumber(
                        Math.round(row.avgAttendancePerEvent * 10) / 10,
                      )}
                    </td>
                    <td className="py-3 text-right tabular-nums text-neutral-700">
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
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Event type</th>
                  <th className="py-2 pr-4 font-medium">Month</th>
                  <th className="py-2 pr-4 text-right font-medium">Events</th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Registrations
                  </th>
                  <th className="py-2 text-right font-medium">Attendance</th>
                </tr>
              </thead>
              <tbody>
                {sorted.flatMap((row) =>
                  row.monthlyTrend.length === 0
                    ? [
                        <tr
                          key={`${row.eventType}-none`}
                          className="border-b border-neutral-100"
                        >
                          <td className="py-2 pr-4 text-neutral-900">
                            {eventTypeLabel(row.eventType)}
                          </td>
                          <td className="py-2 pr-4 text-neutral-500">
                            No dated events
                          </td>
                          <td className="py-2 pr-4 text-right text-neutral-500">
                            -
                          </td>
                          <td className="py-2 pr-4 text-right text-neutral-500">
                            -
                          </td>
                          <td className="py-2 text-right text-neutral-500">
                            -
                          </td>
                        </tr>,
                      ]
                    : row.monthlyTrend.map((month) => (
                        <tr
                          key={`${row.eventType}-${month.month}`}
                          className="border-b border-neutral-100"
                        >
                          <td className="py-2 pr-4 text-neutral-900">
                            {eventTypeLabel(row.eventType)}
                          </td>
                          <td className="py-2 pr-4 tabular-nums text-neutral-600">
                            {month.month}
                          </td>
                          <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                            {month.events}
                          </td>
                          <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                            {month.registrations}
                          </td>
                          <td className="py-2 text-right tabular-nums text-neutral-700">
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
