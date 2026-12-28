import Link from "next/link";
import {
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  selectClass,
} from "@/components/ui";
import { listAuditFilterOptions, listAuditLogs } from "@/db/services/audit";
import {
  buildAuditPageHref,
  formatAuditActor,
  formatAuditMetadata,
  normaliseAuditFilters,
  parseAuditPage,
  parseAuditPageSize,
} from "@/lib/audit";
import { formatDateTime } from "@/lib/format";
import { canViewAuditLogs } from "@/lib/rbac";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{
    action?: string;
    actor?: string;
    resourceType?: string;
    from?: string;
    to?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const params = await searchParams;
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Audit log" />;
  }

  if (!canViewAuditLogs(membership.role)) {
    return (
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title="Audit log"
          description="Sensitive changes recorded for this organisation."
        />
        <SectionCard title="Access denied">
          <p className="text-sm text-ink-muted">
            Only organisation owners and admins can view the audit log.
          </p>
        </SectionCard>
      </div>
    );
  }

  const filters = normaliseAuditFilters({
    action: params.action,
    actor: params.actor,
    resourceType: params.resourceType,
    from: params.from,
    to: params.to,
  });
  const page = parseAuditPage(params.page);
  const pageSize = parseAuditPageSize(params.pageSize);

  const [result, options] = await Promise.all([
    listAuditLogs({
      organisationId: membership.organisationId,
      filters,
      page,
      pageSize,
    }),
    listAuditFilterOptions(membership.organisationId),
  ]);

  const fieldClass =
    "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
  const filterLabelClass =
    "block text-xs font-semibold uppercase tracking-wide text-ink-muted";

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <Link
          href="/app/settings"
          className="text-sm text-muted underline decoration-line underline-offset-2 hover:text-ink"
        >
          Back to settings
        </Link>
      </div>

      <PageHeader
        title="Audit log"
        description={`${membership.organisationName} · Sensitive changes recorded for this organisation.`}
      />

      <SectionCard
        title="Filters"
        description="Filter by action, actor, resource type or date. Dates use Asia/Kolkata day boundaries."
      >
        <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="action" className={filterLabelClass}>
              Action
            </label>
            <select
              id="action"
              name="action"
              defaultValue={filters.action ?? ""}
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="">All actions</option>
              {options.actions.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="resourceType" className={filterLabelClass}>
              Resource
            </label>
            <select
              id="resourceType"
              name="resourceType"
              defaultValue={filters.resourceType ?? ""}
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="">All resources</option>
              {options.resourceTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="actor" className={filterLabelClass}>
              Actor
            </label>
            <select
              id="actor"
              name="actor"
              defaultValue={filters.actor ?? ""}
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="">All actors</option>
              {options.actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="from" className={filterLabelClass}>
              From
            </label>
            <input
              id="from"
              name="from"
              type="date"
              defaultValue={filters.from ?? ""}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="to" className={filterLabelClass}>
              To
            </label>
            <input
              id="to"
              name="to"
              type="date"
              defaultValue={filters.to ?? ""}
              className={fieldClass}
            />
          </div>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-5">
            <button type="submit" className={buttonPrimary}>
              Apply filters
            </button>
            <Link href="/app/settings/audit" className={buttonSecondary}>
              Clear
            </Link>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title={`Entries (${result.total})`}
        description={`Page ${result.page} of ${result.totalPages}`}
      >
        {result.rows.length === 0 ? (
          <EmptyState
            title="No audit entries"
            description="No audit entries match these filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Audit log entries</caption>
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">When</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Actor</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Action</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Resource</th>
                  <th scope="col" className="py-2 font-medium">Details</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr key={row.id} className="border-b border-line align-top">
                    <td className="py-2 pr-4 whitespace-nowrap text-muted">
                      {formatDateTime(row.createdAt)}
                    </td>
                    <td className="py-2 pr-4 text-ink">
                      {formatAuditActor(row)}
                    </td>
                    <td className="py-2 pr-4">
                      <span className="inline-flex rounded-full bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-ink">
                        {row.action}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-ink">
                      {row.resourceType}
                      {row.resourceId ? (
                        <span className="block text-xs text-muted">
                          {row.resourceId}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2 text-xs break-words text-muted">
                      {formatAuditMetadata(row.metadata)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between text-sm">
          {result.page > 1 ? (
            <Link
              href={buildAuditPageHref({
                filters,
                page: result.page - 1,
                pageSize,
              })}
              className={buttonSecondary}
            >
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Page {result.page} of {result.totalPages}
          </span>
          {result.page < result.totalPages ? (
            <Link
              href={buildAuditPageHref({
                filters,
                page: result.page + 1,
                pageSize,
              })}
              className={buttonSecondary}
            >
              Next
            </Link>
          ) : (
            <span />
          )}
        </div>
      </SectionCard>
    </div>
  );
}
