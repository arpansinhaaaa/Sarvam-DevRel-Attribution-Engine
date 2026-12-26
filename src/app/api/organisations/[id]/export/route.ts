import { NextResponse } from "next/server";
import {
  buildExportFilename,
  exportOrganisationData,
  OrganisationExportNotFoundError,
} from "@/db/services/export";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canExportData } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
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
    `organisation-export:${user.id}`,
    10,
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

  try {
    const data = await exportOrganisationData(id);
    const filename = buildExportFilename(data.organisation.slug);
    return new NextResponse(JSON.stringify(data, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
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
