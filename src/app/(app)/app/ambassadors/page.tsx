import {
  countAmbassadorsByStatus,
  listAmbassadorsPage,
} from "@/db/services/ambassadors";
import AmbassadorStatusForm from "@/components/ambassador-status-form";
import InviteAmbassadorForm from "@/components/invite-ambassador-form";
import Pagination from "@/components/pagination";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { buildPageHref, parsePagination } from "@/lib/pagination";
import { canManageAmbassadors } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const STATUS_VALUES = [
  "pending",
  "active",
  "inactive",
  "suspended",
  "archived",
] as const;

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatDate(date: Date | null): string {
  return date ? dateFormatter.format(date) : "-";
}

export default async function AmbassadorsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) {
    return null;
  }

  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState
        title="Ambassadors"
        description="Create your organisation on the overview page first. After that you can invite ambassadors and manage the programme here."
      />
    );
  }

  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const status =
    STATUS_VALUES.find((value) => value === params.status) ?? null;

  const { page, pageSize } = parsePagination({
    page: params.page,
    pageSize: params.pageSize,
  });
  const [counts, result] = await Promise.all([
    countAmbassadorsByStatus(membership.organisationId),
    listAmbassadorsPage({
      organisationId: membership.organisationId,
      search: q || null,
      status,
      page,
      pageSize,
    }),
  ]);
  const rows = result.rows;

  const canManage = canManageAmbassadors(membership.role);

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Ambassadors"
        description={`${membership.organisationName}. Status changes are always recorded with a reason; nothing changes automatically.`}
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total" value={counts.total} />
        <StatCard label="Active" value={counts.active} />
        <StatCard label="Pending" value={counts.pending} />
        <StatCard label="Inactive" value={counts.inactive} />
        <StatCard label="Suspended" value={counts.suspended} />
        <StatCard label="Archived" value={counts.archived} />
      </section>

      {canManage ? (
        <InviteAmbassadorForm
          organisationId={membership.organisationId}
        />
      ) : null}

      <SectionCard
        title="Directory"
        description="Search by name or filter by status. Every status change is audit-logged."
      >
        <form
          action="/app/ambassadors"
          method="get"
          className="flex flex-wrap items-end gap-3"
        >
          <div>
            <label
              htmlFor="q"
              className="block text-xs font-medium text-ink"
            >
              Search by name
            </label>
            <input
              id="q"
              name="q"
              type="text"
              maxLength={100}
              defaultValue={q}
              className="mt-1 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            />
          </div>
          <div>
            <label
              htmlFor="status-filter"
              className="block text-xs font-medium text-ink"
            >
              Status
            </label>
            <select
              id="status-filter"
              name="status"
              defaultValue={status ?? ""}
              className="mt-1 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            >
              <option value="">All</option>
              {STATUS_VALUES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand transition-colors hover:bg-brand-hover"
          >
            Apply filters
          </button>
        </form>

        {rows.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title={
                counts.total === 0
                  ? "No ambassadors yet"
                  : "No ambassadors match these filters"
              }
              description={
                counts.total === 0
                  ? "Invite your first ambassador above to start the programme."
                  : "Adjust the search or status filter to see more ambassadors."
              }
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Name</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Location</th>
                  <th scope="col" className="py-2 pr-4 font-medium">College</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Joined</th>
                  {canManage ? (
                    <th scope="col" className="py-2 font-medium">Status change</th>
                  ) : null}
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
                        {row.displayName}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="py-3 pr-4 text-muted">
                        {location || "Not set yet"}
                      </td>
                      <td className="py-3 pr-4 text-muted">
                        {row.collegeName ?? "Not set yet"}
                      </td>
                      <td className="py-3 pr-4 text-muted">
                        {formatDate(row.joinDate)}
                      </td>
                      {canManage ? (
                        <td className="py-3">
                          <AmbassadorStatusForm
                            ambassadorId={row.id}
                            organisationId={membership.organisationId}
                            currentStatus={row.status}
                          />
                        </td>
                      ) : null}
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
              basePath: "/app/ambassadors",
              query: { q, status },
              page: targetPage,
              pageSize,
            })
          }
        />
      </SectionCard>
    </div>
  );
}
