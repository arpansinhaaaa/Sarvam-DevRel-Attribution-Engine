import { NextResponse } from "next/server";
import { z } from "zod";
import {
  removeTeamMember,
  TEAM_ROLES,
  updateTeamMemberRole,
} from "@/db/services/team";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageTeam } from "@/lib/rbac";
import { getRequestId } from "@/lib/request-id";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { teamErrorResponse } from "@/lib/team-http";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  organisationId: z.string().uuid(),
  role: z.enum(TEAM_ROLES),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid team member id." },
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
      { error: "Choose a valid team role." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || !canManageTeam(access.role)) {
    return NextResponse.json(
      { error: "Only the organisation owner can change team roles." },
      { status: 403 },
    );
  }
  try {
    await updateTeamMemberRole({
      organisationId: parsed.data.organisationId,
      memberId: id,
      role: parsed.data.role,
      actorUserId: user.id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return teamErrorResponse(
      error,
      "PATCH /api/team/members/[id]",
      getRequestId(request.headers),
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid team member id." },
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
      { error: "Only the organisation owner can remove team members." },
      { status: 403 },
    );
  }
  try {
    await removeTeamMember({
      organisationId,
      memberId: id,
      actorUserId: user.id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return teamErrorResponse(
      error,
      "DELETE /api/team/members/[id]",
      getRequestId(request.headers),
    );
  }
}
