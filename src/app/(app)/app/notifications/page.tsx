import NotificationsList from "@/components/notifications-list";
import Pagination from "@/components/pagination";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import { listNotifications } from "@/db/services/notifications";
import { buildPageHref, parsePagination } from "@/lib/pagination";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; pageSize?: string; unread?: string }>;
}) {
  const params = await searchParams;
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Notifications" />;
  }

  const pagination = parsePagination({
    page: params.page,
    pageSize: params.pageSize,
    defaultPageSize: 20,
  });
  const unreadOnly = params.unread === "1";
  const result = await listNotifications({
    organisationId: membership.organisationId,
    userId: context.user.id,
    role: membership.role,
    ambassadorId: null,
    page: pagination.page,
    pageSize: pagination.pageSize,
    unreadOnly,
  });

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Notifications"
        description={`${membership.organisationName} · Event reviews, reports and weekly summaries for your account.`}
      />

      <SectionCard
        title={`Notifications (${result.total})`}
        description={
          result.unreadCount > 0
            ? `${result.unreadCount} unread`
            : "You are all caught up."
        }
      >
        <NotificationsList
          organisationId={membership.organisationId}
          role={membership.role}
          notifications={result.rows.map((row) => ({
            id: row.id,
            type: row.type,
            title: row.title,
            body: row.body,
            readAt: row.readAt ? row.readAt.toISOString() : null,
            createdAt: row.createdAt.toISOString(),
          }))}
        />
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          buildHref={(page) =>
            buildPageHref({
              basePath: "/app/notifications",
              query: { unread: unreadOnly ? "1" : undefined },
              page,
              pageSize: pagination.pageSize,
            })
          }
        />
      </SectionCard>
    </div>
  );
}
