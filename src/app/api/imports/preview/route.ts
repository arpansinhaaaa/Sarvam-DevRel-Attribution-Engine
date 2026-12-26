import { NextResponse } from "next/server";
import { z } from "zod";
import {
  mapCsvRows,
  parseImportCsv,
  sanitiseMapping,
} from "@/lib/imports";
import { autoMapColumns, MAX_IMPORT_BYTES } from "@/lib/imports-shared";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageIntegrations } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const previewSchema = z.object({
  organisationId: z.string().uuid(),
  filename: z.string().trim().min(1).max(200),
  csvText: z.string().min(1).max(MAX_IMPORT_BYTES),
  mapping: z.record(z.string(), z.string()).optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `import-preview:${user.id}`,
    60,
    60_000,
    "Too many preview requests. Try again shortly.",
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
  const parsed = previewSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid import preview request." },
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
  const result = mapCsvRows({
    headers: csv.headers,
    rows: csv.rows,
    mapping,
  });
  return NextResponse.json({
    headers: csv.headers,
    rowCount: csv.rowCount,
    truncated: csv.truncated,
    mapping,
    validCount: result.events.length,
    errorCount: result.errors.length,
    preview: result.events.slice(0, 5),
    errors: result.errors.slice(0, 50),
  });
}
