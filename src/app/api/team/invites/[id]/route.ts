import { NextResponse } from "next/server";
import { revokeTeamInvite } from "@/db/services/team";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageTeam } from "@/lib/rbac";
import { getRequestId } from "@/lib/request-id";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { teamErrorResponse } from "@/lib/team-http";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid invitation id." },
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
    `team-manage:${user.id}`,
    30,
    60_000,
    "Too many team changes. Try again shortly.",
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
  if (!access || !canManageTeam(access.role)) {
    return NextResponse.json(
      { error: "Only the organisation owner can revoke invitations." },
      { status: 403 },
    );
  }
  try {
    await revokeTeamInvite({
      organisationId,
      inviteId: id,
      actorUserId: user.id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return teamErrorResponse(
      error,
      "DELETE /api/team/invites/[id]",
      getRequestId(request.headers),
    );
  }
}
