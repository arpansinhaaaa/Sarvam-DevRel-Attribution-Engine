import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteScheduledExport,
  EXPORT_FREQUENCIES,
  ScheduledExportError,
  updateScheduledExport,
} from "@/db/services/scheduled-exports";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageScheduledExports } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  organisationId: z.string().uuid(),
  enabled: z.boolean().optional(),
  frequency: z.enum(EXPORT_FREQUENCIES).optional(),
  recipients: z.array(z.string().trim().min(3).max(200)).min(1).max(20).optional(),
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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid scheduled export id." },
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

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }
  const parsed = patchSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose a valid update." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || !canManageScheduledExports(access.role)) {
    return NextResponse.json(
      { error: "Only organisation owners and admins can manage scheduled exports." },
      { status: 403 },
    );
  }
  try {
    const row = await updateScheduledExport({
      organisationId: parsed.data.organisationId,
      id,
      enabled: parsed.data.enabled,
      frequency: parsed.data.frequency,
      recipients: parsed.data.recipients,
    });
    return NextResponse.json({ scheduledExport: row });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid scheduled export id." },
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

  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !isUuid(organisationId)) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(user.id, organisationId);
  if (!access || !canManageScheduledExports(access.role)) {
    return NextResponse.json(
      { error: "Only organisation owners and admins can manage scheduled exports." },
      { status: 403 },
    );
  }
  try {
    await deleteScheduledExport({ organisationId, id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
