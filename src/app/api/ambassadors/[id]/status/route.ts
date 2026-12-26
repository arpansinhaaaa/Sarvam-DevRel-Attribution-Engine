import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  AmbassadorNotFoundError,
  changeAmbassadorStatus,
} from "@/db/services/ambassadors";
import { getAuth } from "@/lib/auth";
import { canManageAmbassadors } from "@/lib/rbac";
import type { OrganisationRole } from "@/lib/rbac";
import { requireOrganisationRole } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const statusSchema = z.object({
  organisationId: z.string().uuid(),
  status: z.enum(["pending", "active", "inactive", "suspended", "archived"]),
  reason: z.string().trim().max(500).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid ambassador id." },
      { status: 400 },
    );
  }

  const session = await getAuth().api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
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

  const parsed = statusSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid status change request." },
      { status: 400 },
    );
  }

  let role: OrganisationRole | undefined;
  try {
    role = await requireOrganisationRole(
      session.user.id,
      parsed.data.organisationId,
    );
  } catch {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }
  if (!role || !canManageAmbassadors(role)) {
    return NextResponse.json(
      { error: "Your role cannot change ambassador statuses." },
      { status: 403 },
    );
  }

  try {
    await changeAmbassadorStatus({
      organisationId: parsed.data.organisationId,
      ambassadorId: id,
      toStatus: parsed.data.status,
      changedByUserId: session.user.id,
      reason: parsed.data.reason ?? null,
    });
  } catch (error) {
    if (error instanceof AmbassadorNotFoundError) {
      return NextResponse.json(
        { error: "Ambassador not found in this organisation." },
        { status: 404 },
      );
    }
    throw error;
  }

  return NextResponse.json({ ok: true });
}
