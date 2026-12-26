import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteOrganisation,
  OrganisationDeletionError,
} from "@/db/services/organisations";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canDeleteOrganisation } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const deleteSchema = z.object({
  confirmName: z.string().trim().min(1).max(200),
});

export async function DELETE(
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
    `organisation-delete:${user.id}`,
    5,
    60_000,
    "Too many deletion requests. Try again shortly.",
  );
  if (limited) return limited;

  const access = await getOrganisationAccess(user.id, id);
  if (!access || !canDeleteOrganisation(access.role)) {
    return NextResponse.json(
      { error: "Only the organisation owner can delete the organisation." },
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
  const parsed = deleteSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Type the organisation name to confirm deletion." },
      { status: 400 },
    );
  }

  try {
    await deleteOrganisation({
      organisationId: id,
      actorUserId: user.id,
      confirmName: parsed.data.confirmName,
    });
    const response = NextResponse.json({ deleted: true });
    response.cookies.delete("active_organisation_id");
    return response;
  } catch (error) {
    if (error instanceof OrganisationDeletionError) {
      if (error.code === "not_found") {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      if (error.code === "forbidden") {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
