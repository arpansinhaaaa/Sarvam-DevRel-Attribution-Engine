import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createTeamInvite,
  getOrganisationName,
  TEAM_ROLES,
  teamRoleLabel,
} from "@/db/services/team";
import { deliverTeamInviteEmail } from "@/lib/email";
import { getServerEnv } from "@/lib/env";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageTeam } from "@/lib/rbac";
import { getRequestId } from "@/lib/request-id";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { teamErrorResponse } from "@/lib/team-http";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  organisationId: z.string().uuid(),
  email: z.string().trim().email().max(200),
  role: z.enum(TEAM_ROLES),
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
    `team-invite:${user.id}`,
    20,
    60_000,
    "Too many team invitations. Try again shortly.",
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
  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid email and team role." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || !canManageTeam(access.role)) {
    return NextResponse.json(
      { error: "Only the organisation owner can invite team members." },
      { status: 403 },
    );
  }

  try {
    const organisationName = await getOrganisationName(
      parsed.data.organisationId,
    );
    const invite = await createTeamInvite({
      organisationId: parsed.data.organisationId,
      invitedByUserId: user.id,
      email: parsed.data.email,
      role: parsed.data.role,
      appUrl: getServerEnv().APP_URL,
    });
    const emailResult = await deliverTeamInviteEmail({
      to: invite.email,
      organisationName,
      roleLabel: teamRoleLabel(invite.role),
      inviterName: user.name,
      url: invite.inviteUrl,
    });
    return NextResponse.json(
      { ...invite, emailSent: emailResult.sent },
      { status: 201 },
    );
  } catch (error) {
    return teamErrorResponse(
      error,
      "POST /api/team/invites",
      getRequestId(request.headers),
    );
  }
}
