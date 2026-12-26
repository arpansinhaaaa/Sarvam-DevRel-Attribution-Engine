import { and, count, desc, eq, inArray, isNull, or, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { notifications, organisationMembers, users } from "@/db/schema";
import {
  notificationAudience,
  type NotificationAudience,
} from "@/lib/notifications";
import type { OrganisationRole } from "@/lib/rbac";

export { notificationAudience, type NotificationAudience };

export const NOTIFICATION_PAGE_SIZE = 20;
export const NOTIFICATION_MAX_PAGE_SIZE = 100;

/** Roles that receive the weekly report email and in-app notification. */
export const REPORT_RECIPIENT_ROLES = [
  "organisation_owner",
  "organisation_admin",
  "devrel_manager",
] as const;

export type NotificationViewer = {
  organisationId: string;
  userId: string;
  role: OrganisationRole;
  ambassadorId: string | null;
};

export type NotificationRow = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  readAt: Date | null;
  createdAt: Date;
};

export type NotificationPage = {
  rows: NotificationRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  unreadCount: number;
};

function visibilityWhere(viewer: NotificationViewer): SQL | undefined {
  const audience = notificationAudience(viewer.role, viewer.ambassadorId);
  if (audience === "ambassador" && viewer.ambassadorId) {
    return and(
      eq(notifications.organisationId, viewer.organisationId),
      or(
        eq(notifications.ambassadorId, viewer.ambassadorId),
        eq(notifications.userId, viewer.userId),
      ),
    );
  }
  if (audience === "reviewer") {
    return and(
      eq(notifications.organisationId, viewer.organisationId),
      or(
        eq(notifications.userId, viewer.userId),
        and(isNull(notifications.userId), isNull(notifications.ambassadorId)),
      ),
    );
  }
  return and(
    eq(notifications.organisationId, viewer.organisationId),
    eq(notifications.userId, viewer.userId),
  );
}

export async function listNotifications(
  input: NotificationViewer & {
    page?: number;
    pageSize?: number;
    unreadOnly?: boolean;
  },
): Promise<NotificationPage> {
  const db = getDb();
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(
    NOTIFICATION_MAX_PAGE_SIZE,
    Math.max(1, input.pageSize ?? NOTIFICATION_PAGE_SIZE),
  );
  const baseWhere = visibilityWhere(input);
  const listWhere = input.unreadOnly
    ? and(baseWhere, isNull(notifications.readAt))
    : baseWhere;

  const [rows, totalRows, unreadRows] = await Promise.all([
    db
      .select({
        id: notifications.id,
        type: notifications.type,
        title: notifications.title,
        body: notifications.body,
        readAt: notifications.readAt,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(listWhere)
      .orderBy(desc(notifications.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ total: count() }).from(notifications).where(listWhere),
    db
      .select({ total: count() })
      .from(notifications)
      .where(and(baseWhere, isNull(notifications.readAt))),
  ]);

  const total = Number(totalRows[0]?.total ?? 0);
  return {
    rows,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    unreadCount: Number(unreadRows[0]?.total ?? 0),
  };
}

export async function countUnreadNotifications(
  viewer: NotificationViewer,
): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ total: count() })
    .from(notifications)
    .where(and(visibilityWhere(viewer), isNull(notifications.readAt)));
  return Number(row?.total ?? 0);
}

export async function markNotificationRead(
  viewer: NotificationViewer & { notificationId: string },
): Promise<boolean> {
  const db = getDb();
  const [existing] = await db
    .select({ id: notifications.id, readAt: notifications.readAt })
    .from(notifications)
    .where(
      and(
        eq(notifications.id, viewer.notificationId),
        visibilityWhere(viewer),
      ),
    )
    .limit(1);
  if (!existing) return false;
  if (!existing.readAt) {
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(eq(notifications.id, existing.id));
  }
  return true;
}

export async function markAllNotificationsRead(
  viewer: NotificationViewer,
): Promise<number> {
  const db = getDb();
  const updated = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(visibilityWhere(viewer), isNull(notifications.readAt)))
    .returning({ id: notifications.id });
  return updated.length;
}

export async function createNotification(input: {
  organisationId: string;
  userId?: string | null;
  ambassadorId?: string | null;
  type: string;
  title: string;
  body?: string | null;
}): Promise<{ id: string }> {
  const db = getDb();
  const [row] = await db
    .insert(notifications)
    .values({
      organisationId: input.organisationId,
      userId: input.userId ?? null,
      ambassadorId: input.ambassadorId ?? null,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
    })
    .returning({ id: notifications.id });
  return row;
}

export type ReportRecipient = {
  userId: string;
  name: string;
  email: string;
  role: string;
};

/** Owners, admins and managers who receive the weekly report. */
export async function listReportRecipients(
  organisationId: string,
): Promise<ReportRecipient[]> {
  const db = getDb();
  return db
    .select({
      userId: users.id,
      name: users.name,
      email: users.email,
      role: organisationMembers.role,
    })
    .from(organisationMembers)
    .innerJoin(users, eq(organisationMembers.userId, users.id))
    .where(
      and(
        eq(organisationMembers.organisationId, organisationId),
        inArray(organisationMembers.role, [...REPORT_RECIPIENT_ROLES]),
      ),
    );
}
