import { NextResponse } from "next/server";
import { z } from "zod";
import { transferOwnership } from "@/db/services/team";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageTeam } from "@/lib/rbac";
import { getRequestId } from "@/lib/request-id";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { teamErrorResponse } from "@/lib/team-http";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  organisationId: z.string().uuid(),
  memberId: z.string().uuid(),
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
    `team-transfer:${user.id}`,
    10,
    60_000,
    "Too many ownership transfer attempts. Try again shortly.",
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
      { error: "Choose a team member to transfer ownership to." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || !canManageTeam(access.role)) {
    return NextResponse.json(
      { error: "Only the organisation owner can transfer ownership." },
      { status: 403 },
    );
  }
  try {
    await transferOwnership({
      organisationId: parsed.data.organisationId,
      newOwnerMemberId: parsed.data.memberId,
      actorUserId: user.id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return teamErrorResponse(
      error,
      "POST /api/team/transfer",
      getRequestId(request.headers),
    );
  }
}
