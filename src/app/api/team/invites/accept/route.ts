import { NextResponse } from "next/server";
import { z } from "zod";
import {
  acceptTeamInvite,
  getOrganisationName,
  teamRoleLabel,
} from "@/db/services/team";
import { deliverNotificationEmail } from "@/lib/email";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { getRequestId } from "@/lib/request-id";
import {
  ACTIVE_ORGANISATION_COOKIE,
  getCurrentUser,
} from "@/lib/server/session";
import { teamErrorResponse } from "@/lib/team-http";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  token: z.string().trim().min(10).max(200),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in to accept an invitation." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `team-accept:${user.id}`,
    20,
    60_000,
    "Too many attempts. Try again shortly.",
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
      { error: "This invitation link is not valid." },
      { status: 400 },
    );
  }
  try {
    const result = await acceptTeamInvite({
      token: parsed.data.token,
      userId: user.id,
    });
    if (result.inviter) {
      try {
        const organisationName = await getOrganisationName(
          result.organisationId,
        );
        await deliverNotificationEmail({
          to: result.inviter.email,
          name: result.inviter.name,
          title: "Team invitation accepted",
          body: `${user.name} joined ${organisationName} as ${teamRoleLabel(result.role)}.`,
          url: `${getServerEnv().APP_URL.replace(/\/+$/, "")}/app/settings/team`,
        });
      } catch (error) {
        logger.warn("Team invite acceptance email failed.", {
          organisationId: result.organisationId,
          requestId: getRequestId(request.headers),
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
    const response = NextResponse.json({
      ok: true,
      organisationId: result.organisationId,
      role: result.role,
    });
    response.cookies.set(ACTIVE_ORGANISATION_COOKIE, result.organisationId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      secure: process.env.NODE_ENV === "production",
    });
    return response;
  } catch (error) {
    return teamErrorResponse(
      error,
      "POST /api/team/invites/accept",
      getRequestId(request.headers),
    );
  }
}
