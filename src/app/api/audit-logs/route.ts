import { NextResponse } from "next/server";
import { z } from "zod";
import { listAuditLogs } from "@/db/services/audit";
import {
  normaliseAuditFilters,
  parseAuditPage,
  parseAuditPageSize,
} from "@/lib/audit";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canViewAuditLogs } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `audit-logs:${user.id}`,
    60,
    60_000,
    "Too many requests. Try again shortly.",
  );
  if (limited) return limited;

  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !z.string().uuid().safeParse(organisationId).success) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(user.id, organisationId);
  if (!access || !canViewAuditLogs(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot view the audit log." },
      { status: 403 },
    );
  }

  const filters = normaliseAuditFilters({
    action: url.searchParams.get("action") ?? undefined,
    actor: url.searchParams.get("actor") ?? undefined,
    resourceType: url.searchParams.get("resourceType") ?? undefined,
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
  });
  const page = parseAuditPage(url.searchParams.get("page") ?? undefined);
  const pageSize = parseAuditPageSize(
    url.searchParams.get("pageSize") ?? undefined,
  );

  const result = await listAuditLogs({
    organisationId,
    filters,
    page,
    pageSize,
  });
  return NextResponse.json(result);
}
