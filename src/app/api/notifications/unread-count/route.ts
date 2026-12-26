import { NextResponse } from "next/server";
import { z } from "zod";
import { countUnreadNotifications } from "@/db/services/notifications";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `notifications-count:${user.id}`,
    180,
    60_000,
    "Too many requests. Try again shortly.",
  );
  if (limited) return limited;

  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !z.string().uuid().safeParse(organisationId).success) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(user.id, organisationId);
  if (!access) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }

  const unreadCount = await countUnreadNotifications({
    organisationId,
    userId: user.id,
    role: access.role,
    ambassadorId: access.ambassadorId,
  });
  return NextResponse.json({ unreadCount });
}
