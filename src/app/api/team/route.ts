import { NextResponse } from "next/server";
import {
  listTeamInvites,
  listTeamMembers,
} from "@/db/services/team";
import { canManageTeam, canViewTeam } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !isUuid(organisationId)) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(user.id, organisationId);
  if (!access || !canViewTeam(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot view the team." },
      { status: 403 },
    );
  }
  const [members, invites] = await Promise.all([
    listTeamMembers(organisationId),
    listTeamInvites(organisationId),
  ]);
  return NextResponse.json({
    members,
    invites,
    canManage: canManageTeam(access.role),
  });
}
