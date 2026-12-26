import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createScheduledExport,
  EXPORT_FREQUENCIES,
  EXPORT_FORMATS,
  listScheduledExports,
  ScheduledExportError,
} from "@/db/services/scheduled-exports";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageScheduledExports } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  dataset: z.string().trim().min(1).max(80),
  format: z.enum(EXPORT_FORMATS),
  frequency: z.enum(EXPORT_FREQUENCIES),
  recipients: z.array(z.string().trim().min(3).max(200)).min(1).max(20),
});

function errorResponse(error: unknown) {
  if (error instanceof ScheduledExportError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.code === "not_found" ? 404 : 400 },
    );
  }
  throw error;
}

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
  const access = await getOrganisationAccess(user.id, id);
  if (!access || !canManageScheduledExports(access.role)) {
    return NextResponse.json(
      { error: "Only organisation owners and admins can manage scheduled exports." },
      { status: 403 },
    );
  }
  const rows = await listScheduledExports(id);
  return NextResponse.json({ scheduledExports: rows });
}

export async function POST(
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
    `scheduled-exports:${user.id}`,
    30,
    60_000,
    "Too many requests. Try again shortly.",
  );
  if (limited) return limited;

  const access = await getOrganisationAccess(user.id, id);
  if (!access || !canManageScheduledExports(access.role)) {
    return NextResponse.json(
      { error: "Only organisation owners and admins can manage scheduled exports." },
      { status: 403 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }
  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose a dataset, format, frequency and at least one recipient." },
      { status: 400 },
    );
  }

  try {
    const row = await createScheduledExport({
      organisationId: id,
      dataset: parsed.data.dataset,
      format: parsed.data.format,
      frequency: parsed.data.frequency,
      recipients: parsed.data.recipients,
      actorUserId: user.id,
    });
    return NextResponse.json({ scheduledExport: row }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
