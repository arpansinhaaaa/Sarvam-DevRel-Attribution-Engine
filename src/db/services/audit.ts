import { and, count, desc, eq, gte, lte, or, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { ambassadors, auditLogs, users } from "@/db/schema";
import {
  AUDIT_MAX_PAGE_SIZE,
  AUDIT_PAGE_SIZE,
  type AuditLogFilters,
} from "@/lib/audit";
import { resolveDateBounds } from "@/lib/date-range";
import { isUuid } from "@/lib/validation";

export type AuditLogRow = {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
  actorUserId: string | null;
  actorUserName: string | null;
  actorUserEmail: string | null;
  actorAmbassadorId: string | null;
  actorAmbassadorName: string | null;
};

export type AuditLogPage = {
  rows: AuditLogRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type AuditFilterOptions = {
  actions: string[];
  resourceTypes: string[];
  actors: Array<{ id: string; label: string }>;
};

function buildAuditWhere(
  organisationId: string,
  filters: AuditLogFilters,
): SQL | undefined {
  const conditions: SQL[] = [eq(auditLogs.organisationId, organisationId)];
  if (filters.action) {
    conditions.push(eq(auditLogs.action, filters.action));
  }
  if (filters.resourceType) {
    conditions.push(eq(auditLogs.resourceType, filters.resourceType));
  }
  if (filters.actor) {
    const actorConditions: SQL[] = [eq(auditLogs.actorUserId, filters.actor)];
    if (isUuid(filters.actor)) {
      actorConditions.push(eq(auditLogs.actorAmbassadorId, filters.actor));
    }
    const actorCondition = or(...actorConditions);
    if (actorCondition) conditions.push(actorCondition);
  }
  const bounds = resolveDateBounds({ from: filters.from, to: filters.to });
  if (bounds.from) conditions.push(gte(auditLogs.createdAt, bounds.from));
  if (bounds.to) conditions.push(lte(auditLogs.createdAt, bounds.to));
  return and(...conditions);
}

export async function listAuditLogs(input: {
  organisationId: string;
  filters?: AuditLogFilters;
  page?: number;
  pageSize?: number;
}): Promise<AuditLogPage> {
  const db = getDb();
  const filters = input.filters ?? {};
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(
    AUDIT_MAX_PAGE_SIZE,
    Math.max(1, input.pageSize ?? AUDIT_PAGE_SIZE),
  );
  const where = buildAuditWhere(input.organisationId, filters);

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        resourceType: auditLogs.resourceType,
        resourceId: auditLogs.resourceId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
        actorUserId: auditLogs.actorUserId,
        actorUserName: users.name,
        actorUserEmail: users.email,
        actorAmbassadorId: auditLogs.actorAmbassadorId,
        actorAmbassadorName: ambassadors.displayName,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .leftJoin(ambassadors, eq(auditLogs.actorAmbassadorId, ambassadors.id))
      .where(where)
      .orderBy(desc(auditLogs.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ total: count() }).from(auditLogs).where(where),
  ]);

  const total = Number(totalRows[0]?.total ?? 0);
  return {
    rows,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function listAuditFilterOptions(
  organisationId: string,
): Promise<AuditFilterOptions> {
  const db = getDb();
  const [actionRows, resourceRows, userActorRows, ambassadorActorRows] =
    await Promise.all([
      db
        .selectDistinct({ action: auditLogs.action })
        .from(auditLogs)
        .where(eq(auditLogs.organisationId, organisationId))
        .orderBy(auditLogs.action),
      db
        .selectDistinct({ resourceType: auditLogs.resourceType })
        .from(auditLogs)
        .where(eq(auditLogs.organisationId, organisationId))
        .orderBy(auditLogs.resourceType),
      db
        .selectDistinct({
          actorUserId: auditLogs.actorUserId,
          actorUserName: users.name,
          actorUserEmail: users.email,
        })
        .from(auditLogs)
        .leftJoin(users, eq(auditLogs.actorUserId, users.id))
        .where(eq(auditLogs.organisationId, organisationId)),
      db
        .selectDistinct({
          actorAmbassadorId: auditLogs.actorAmbassadorId,
          actorAmbassadorName: ambassadors.displayName,
        })
        .from(auditLogs)
        .leftJoin(ambassadors, eq(auditLogs.actorAmbassadorId, ambassadors.id))
        .where(eq(auditLogs.organisationId, organisationId)),
    ]);

  const actors = new Map<string, string>();
  for (const row of userActorRows) {
    if (!row.actorUserId) continue;
    const label = row.actorUserName
      ? `${row.actorUserName}${row.actorUserEmail ? ` (${row.actorUserEmail})` : ""}`
      : (row.actorUserEmail ?? row.actorUserId);
    actors.set(row.actorUserId, label);
  }
  for (const row of ambassadorActorRows) {
    if (!row.actorAmbassadorId) continue;
    actors.set(
      row.actorAmbassadorId,
      `Ambassador: ${row.actorAmbassadorName ?? row.actorAmbassadorId.slice(0, 8)}`,
    );
  }

  return {
    actions: actionRows.map((row) => row.action),
    resourceTypes: resourceRows.map((row) => row.resourceType),
    actors: [...actors.entries()]
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  };
}
