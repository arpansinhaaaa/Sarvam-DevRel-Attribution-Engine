import { NextResponse } from "next/server";
import { z } from "zod";
import { markAllNotificationsRead } from "@/db/services/notifications";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  organisationId: z.string().uuid(),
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
    `notifications-read-all:${user.id}`,
    60,
    60_000,
    "Too many requests. Try again shortly.",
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
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }

  const updated = await markAllNotificationsRead({
    organisationId: parsed.data.organisationId,
    userId: user.id,
    role: access.role,
    ambassadorId: access.ambassadorId,
  });
  return NextResponse.json({ ok: true, updated, unreadCount: 0 });
}
