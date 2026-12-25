import {
  countAmbassadorsByStatus,
  listAmbassadors,
} from "@/db/services/ambassadors";
import AmbassadorStatusForm from "@/components/ambassador-status-form";
import InviteAmbassadorForm from "@/components/invite-ambassador-form";
import { canManageAmbassadors } from "@/lib/rbac";
import type { AmbassadorStatus } from "@/lib/rbac";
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

function statusBadgeClass(status: AmbassadorStatus): string {
  switch (status) {
    case "active":
      return "border-green-200 bg-green-50 text-green-700";
    case "pending":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "suspended":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-neutral-200 bg-neutral-100 text-neutral-600";
  }
}

export default async function AmbassadorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) {
    return null;
  }

  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">
          Ambassadors
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first. After that
          you can invite ambassadors and manage the programme here.
        </p>
      </div>
    );
  }

  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const status =
    STATUS_VALUES.find((value) => value === params.status) ?? null;

  const [counts, rows] = await Promise.all([
    countAmbassadorsByStatus(membership.organisationId),
    listAmbassadors({
      organisationId: membership.organisationId,
      search: q || null,
      status,
    }),
  ]);

  const canManage = canManageAmbassadors(membership.role);

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">
          Ambassadors
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          {membership.organisationName}. Status changes are always recorded
          with a reason; nothing changes automatically.
        </p>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Total", value: counts.total },
          { label: "Active", value: counts.active },
          { label: "Pending", value: counts.pending },
          { label: "Inactive", value: counts.inactive },
          { label: "Suspended", value: counts.suspended },
          { label: "Archived", value: counts.archived },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border border-neutral-200 p-4"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              {stat.label}
            </p>
            <p className="mt-1 text-xl font-semibold text-neutral-900">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {canManage ? (
        <InviteAmbassadorForm
          organisationId={membership.organisationId}
        />
      ) : null}

      <section className="rounded-lg border border-neutral-200 p-5">
        <h2 className="text-sm font-semibold text-neutral-900">
          Directory
        </h2>
        <form
          action="/app/ambassadors"
          method="get"
          className="mt-3 flex flex-wrap items-end gap-3"
        >
          <div>
            <label
              htmlFor="q"
              className="block text-xs font-medium text-neutral-700"
            >
              Search by name
            </label>
            <input
              id="q"
              name="q"
              type="text"
              maxLength={100}
              defaultValue={q}
              className="mt-1 rounded-md border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-900"
            />
          </div>
          <div>
            <label
              htmlFor="status-filter"
              className="block text-xs font-medium text-neutral-700"
            >
              Status
            </label>
            <select
              id="status-filter"
              name="status"
              defaultValue={status ?? ""}
              className="mt-1 rounded-md border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-900"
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
            className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
          >
            Apply filters
          </button>
        </form>

        {rows.length === 0 ? (
          <p className="mt-6 text-sm text-neutral-600">
            {counts.total === 0
              ? "No ambassadors yet. Invite your first ambassador above."
              : "No ambassadors match these filters."}
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Location</th>
                  <th className="py-2 pr-4 font-medium">College</th>
                  <th className="py-2 pr-4 font-medium">Joined</th>
                  {canManage ? (
                    <th className="py-2 font-medium">Status change</th>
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
                      className="border-b border-neutral-100 align-top"
                    >
                      <td className="py-3 pr-4 font-medium text-neutral-900">
                        {row.displayName}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-xs ${statusBadgeClass(row.status)}`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-neutral-600">
                        {location || "Not set yet"}
                      </td>
                      <td className="py-3 pr-4 text-neutral-600">
                        {row.collegeName ?? "Not set yet"}
                      </td>
                      <td className="py-3 pr-4 text-neutral-600">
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
      </section>
    </div>
  );
}
