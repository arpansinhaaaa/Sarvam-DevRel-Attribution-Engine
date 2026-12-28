import { NextResponse } from "next/server";
import {
  exportOrganisationCsv,
  isExportCsvDataset,
  OrganisationExportNotFoundError,
} from "@/db/services/export";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canExportData } from "@/lib/rbac";
import { resolveHubFilters } from "@/lib/server/hub-filters";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid organisation id." },
      { status: 400 },
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `organisation-export-csv:${user.id}`,
    20,
    60_000,
    "Too many export requests. Try again shortly.",
  );
  if (limited) return limited;

  const access = await getOrganisationAccess(user.id, id);
  if (!access || !canExportData(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot export organisation data." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const dataset = url.searchParams.get("dataset") ?? "";
  if (!isExportCsvDataset(dataset)) {
    return NextResponse.json(
      { error: "Choose a valid export dataset." },
      { status: 400 },
    );
  }

  const { filters } = resolveHubFilters({
    organisationId: id,
    params: {
      preset: url.searchParams.get("preset") ?? undefined,
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      stateId: url.searchParams.get("stateId") ?? undefined,
      cityId: url.searchParams.get("cityId") ?? undefined,
      collegeId: url.searchParams.get("collegeId") ?? undefined,
      eventType: url.searchParams.get("eventType") ?? undefined,
      campaignId: url.searchParams.get("campaignId") ?? undefined,
    },
    defaultPreset: "last_90",
  });

  try {
    const result = await exportOrganisationCsv(id, dataset, filters);
    return new NextResponse(result.csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${result.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof OrganisationExportNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
