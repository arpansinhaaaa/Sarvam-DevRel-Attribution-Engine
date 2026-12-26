import { NextResponse } from "next/server";
import { z } from "zod";
import {
  countUnreadNotifications,
  markNotificationRead,
} from "@/db/services/notifications";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid notification id." },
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
    `notifications-mark:${user.id}`,
    120,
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

  const viewer = {
    organisationId,
    userId: user.id,
    role: access.role,
    ambassadorId: access.ambassadorId,
  };
  const found = await markNotificationRead({
    ...viewer,
    notificationId: id,
  });
  if (!found) {
    return NextResponse.json(
      { error: "Notification not found." },
      { status: 404 },
    );
  }
  const unreadCount = await countUnreadNotifications(viewer);
  return NextResponse.json({ ok: true, unreadCount });
}
