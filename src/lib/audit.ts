export const AUDIT_PAGE_SIZE = 25;
export const AUDIT_MAX_PAGE_SIZE = 100;

export type AuditLogFilters = {
  action?: string;
  actor?: string;
  resourceType?: string;
  from?: string;
  to?: string;
};

export function parseAuditPage(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function parseAuditPageSize(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return AUDIT_PAGE_SIZE;
  return Math.min(parsed, AUDIT_MAX_PAGE_SIZE);
}

export function normaliseAuditFilters(input: {
  action?: string;
  actor?: string;
  resourceType?: string;
  from?: string;
  to?: string;
}): AuditLogFilters {
  const clean = (value: string | undefined) =>
    typeof value === "string" && value.trim().length > 0
      ? value.trim()
      : undefined;
  return {
    action: clean(input.action),
    actor: clean(input.actor),
    resourceType: clean(input.resourceType),
    from: clean(input.from),
    to: clean(input.to),
  };
}

export function buildAuditPageHref(input: {
  filters: AuditLogFilters;
  page: number;
  pageSize: number;
}): string {
  const search = new URLSearchParams();
  if (input.filters.action) search.set("action", input.filters.action);
  if (input.filters.actor) search.set("actor", input.filters.actor);
  if (input.filters.resourceType) {
    search.set("resourceType", input.filters.resourceType);
  }
  if (input.filters.from) search.set("from", input.filters.from);
  if (input.filters.to) search.set("to", input.filters.to);
  if (input.pageSize !== AUDIT_PAGE_SIZE) {
    search.set("pageSize", String(input.pageSize));
  }
  if (input.page > 1) search.set("page", String(input.page));
  const query = search.toString();
  return `/app/settings/audit${query ? `?${query}` : ""}`;
}

export function formatAuditActor(row: {
  actorUserName?: string | null;
  actorUserEmail?: string | null;
  actorAmbassadorName?: string | null;
  actorAmbassadorId?: string | null;
}): string {
  if (row.actorUserName) {
    return row.actorUserEmail
      ? `${row.actorUserName} (${row.actorUserEmail})`
      : row.actorUserName;
  }
  if (row.actorUserEmail) return row.actorUserEmail;
  if (row.actorAmbassadorName) return `Ambassador: ${row.actorAmbassadorName}`;
  if (row.actorAmbassadorId) {
    return `Ambassador ${row.actorAmbassadorId.slice(0, 8)}`;
  }
  return "System";
}

export function formatAuditMetadata(
  metadata: Record<string, unknown> | null | undefined,
): string {
  if (!metadata) return "—";
  const entries = Object.entries(metadata);
  if (entries.length === 0) return "—";
  return entries
    .map(
      ([key, value]) =>
        `${key}=${typeof value === "string" ? value : JSON.stringify(value)}`,
    )
    .join(", ");
}
