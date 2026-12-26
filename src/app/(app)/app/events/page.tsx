import Link from "next/link";
import {
  countEventsByStatus,
  listEventsPage,
} from "@/db/services/events";
import {
  listAmbassadorOptions,
  listCampaignOptions,
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import CreateEventForm from "@/components/create-event-form";
import Pagination from "@/components/pagination";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { EVENT_STATUSES, EVENT_TYPES, eventTypeLabel } from "@/lib/events";
import { formatDate } from "@/lib/format";
import { buildPageHref, parsePagination } from "@/lib/pagination";
import { canManageProgramme } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    eventType?: string;
    stateId?: string;
    cityId?: string;
    collegeId?: string;
    campaignId?: string;
    q?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState
        title="Events"
        description="Create your organisation on the overview page first. Events, approvals and reports live inside an organisation workspace."
      />
    );
  }

  const params = await searchParams;
  const status =
    EVENT_STATUSES.find((value) => value === params.status) ?? null;
  const eventType =
    typeof params.eventType === "string" && params.eventType.length > 0
      ? params.eventType
      : null;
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
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";

  const { page, pageSize } = parsePagination({
    page: params.page,
    pageSize: params.pageSize,
  });
  const [
    counts,
    result,
    states,
    cities,
    colleges,
    campaigns,
    ambassadors,
  ] = await Promise.all([
    countEventsByStatus(membership.organisationId),
    listEventsPage({
      organisationId: membership.organisationId,
      status,
      eventType,
      stateId,
      cityId,
      collegeId,
      campaignId,
      search: q || null,
      page,
      pageSize,
    }),
    listStates(),
    listCities(),
    listColleges(),
    listCampaignOptions(membership.organisationId),
    listAmbassadorOptions(membership.organisationId),
  ]);
  const rows = result.rows;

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
      <PageHeader
        title="Events"
        description={`${membership.organisationName}. Ambassador events go through review; DevRel-created events skip submission and keep the same report workflow.`}
        actions={
          <Link
            href="/app/events/performance"
            className="rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Event type performance
          </Link>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        <StatCard label="Total" value={counts.total} />
        <StatCard
          label="Approval queue"
          value={counts.submitted}
          hint="Submitted, awaiting review"
        />
        <StatCard label="Approved" value={counts.approved} />
        <StatCard label="Completed" value={counts.completed} />
        <StatCard label="Draft" value={counts.draft} />
        <StatCard label="Rejected" value={counts.rejected} />
        <StatCard label="Cancelled" value={counts.cancelled} />
      </section>

      {canManageProgramme(membership.role) ? (
        <CreateEventForm
          organisationId={membership.organisationId}
          mode="devrel"
          states={states}
          cities={cities}
          colleges={colleges}
          campaigns={campaigns}
          ambassadors={ambassadors}
        />
      ) : null}

      <SectionCard
        title="Event directory"
        description="Only approved and completed events feed official performance metrics."
      >
        <form
          action="/app/events"
          method="get"
          className="flex flex-wrap items-end gap-3"
        >
          <div>
            <label
              htmlFor="event-search"
              className="block text-xs font-medium text-ink"
            >
              Search
            </label>
            <input
              id="event-search"
              name="q"
              type="text"
              maxLength={100}
              defaultValue={q}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            />
          </div>
          <div>
            <label
              htmlFor="event-status-filter"
              className="block text-xs font-medium text-ink"
            >
              Status
            </label>
            <select
              id="event-status-filter"
              name="status"
              defaultValue={status ?? ""}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            >
              <option value="">All</option>
              {EVENT_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="event-type-filter"
              className="block text-xs font-medium text-ink"
            >
              Type
            </label>
            <select
              id="event-type-filter"
              name="eventType"
              defaultValue={eventType ?? ""}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            >
              <option value="">All</option>
              {EVENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="event-state-filter"
              className="block text-xs font-medium text-ink"
            >
              State / UT
            </label>
            <select
              id="event-state-filter"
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
              htmlFor="event-city-filter"
              className="block text-xs font-medium text-ink"
            >
              City
            </label>
            <select
              id="event-city-filter"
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
              htmlFor="event-college-filter"
              className="block text-xs font-medium text-ink"
            >
              College
            </label>
            <select
              id="event-college-filter"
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
                htmlFor="event-campaign-filter"
                className="block text-xs font-medium text-ink"
              >
                Campaign
              </label>
              <select
                id="event-campaign-filter"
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
          <button
            type="submit"
            className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand"
          >
            Apply filters
          </button>
        </form>

        {rows.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title={
                counts.total === 0
                  ? "No events yet"
                  : "No events match these filters"
              }
              description={
                counts.total === 0
                  ? "Create an event above, or invite an ambassador to submit one."
                  : "Adjust the filters to see more events."
              }
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Event</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Type</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Starts</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Organiser</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Location</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Regs</th>
                  <th scope="col" className="py-2 text-right font-medium">Attended</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const location = [row.cityName, row.stateName]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <tr
                      key={row.id}
                      className="border-b border-line align-top"
                    >
                      <td className="py-3 pr-4 font-medium text-ink">
                        <Link
                          href={`/app/events/${row.id}`}
                          className="underline decoration-line underline-offset-2 hover:decoration-ink"
                        >
                          {row.name}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-muted">
                        {eventTypeLabel(row.eventType)}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="py-3 pr-4 text-muted">
                        {formatDate(row.startsAt)}
                      </td>
                      <td className="py-3 pr-4 text-muted">
                        {row.organiserName ?? "-"}
                      </td>
                      <td className="py-3 pr-4 text-muted">
                        {location || "Not specified"}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums text-ink">
                        {row.registrations}
                      </td>
                      <td className="py-3 text-right tabular-nums text-ink">
                        {row.attendance}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          buildHref={(targetPage) =>
            buildPageHref({
              basePath: "/app/events",
              query: {
                status,
                eventType,
                stateId,
                cityId,
                collegeId,
                campaignId,
                q,
              },
              page: targetPage,
              pageSize,
            })
          }
        />
      </SectionCard>
    </div>
  );
}
