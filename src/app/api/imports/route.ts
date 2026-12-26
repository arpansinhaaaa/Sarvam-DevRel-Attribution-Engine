import { NextResponse } from "next/server";
import { z } from "zod";
import {
  importCanonicalEvents,
  listImportBatchesPage,
} from "@/db/services/imports";
import {
  mapCsvRows,
  parseImportCsv,
  sanitiseMapping,
} from "@/lib/imports";
import { autoMapColumns, MAX_IMPORT_BYTES } from "@/lib/imports-shared";
import { parsePagination } from "@/lib/pagination";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageIntegrations, canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const importSchema = z.object({
  organisationId: z.string().uuid(),
  filename: z.string().trim().min(1).max(200),
  csvText: z.string().min(1).max(MAX_IMPORT_BYTES),
  mapping: z.record(z.string(), z.string()).optional(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !z.string().uuid().safeParse(organisationId).success) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(user.id, organisationId);
  if (!access || access.role === "ambassador" || !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }
  const { page, pageSize } = parsePagination({
    page: url.searchParams.get("page"),
    pageSize: url.searchParams.get("pageSize"),
  });
  const result = await listImportBatchesPage({
    organisationId,
    page,
    pageSize,
  });
  return NextResponse.json({
    batches: result.rows,
    pagination: {
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    },
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `import:${user.id}`,
    20,
    60_000,
    "Too many import requests. Try again shortly.",
  );
  if (limited) return limited;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }
  const parsed = importSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid import request." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageIntegrations(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot import data." },
      { status: 403 },
    );
  }
  const csv = parseImportCsv(parsed.data.csvText);
  if (csv.headers.length === 0) {
    return NextResponse.json(
      { error: "The CSV file has no header row." },
      { status: 400 },
    );
  }
  if (new Set(csv.headers).size !== csv.headers.length) {
    return NextResponse.json(
      { error: "CSV headers must be unique." },
      { status: 400 },
    );
  }
  const mapping =
    parsed.data.mapping && Object.keys(parsed.data.mapping).length > 0
      ? sanitiseMapping(parsed.data.mapping)
      : autoMapColumns(csv.headers);
  const mapped = mapCsvRows({
    headers: csv.headers,
    rows: csv.rows,
    mapping,
  });
  if (mapped.events.length === 0) {
    return NextResponse.json(
      {
        error: "No valid rows to import.",
        rowErrors: mapped.errors.slice(0, 100),
      },
      { status: 400 },
    );
  }
  const result = await importCanonicalEvents({
    organisationId: parsed.data.organisationId,
    actorUserId: user.id,
    filename: parsed.data.filename,
    events: mapped.events.map((item) => item.event),
    rowErrors: mapped.errors,
  });
  return NextResponse.json(
    {
      batchId: result.batchId,
      status: result.status,
      accepted: result.accepted,
      duplicates: result.duplicates,
      rejected: result.rejected,
      rowErrors: mapped.errors.slice(0, 100),
    },
    { status: 201 },
  );
}
