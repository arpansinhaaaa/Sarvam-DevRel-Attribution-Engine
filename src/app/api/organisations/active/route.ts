import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { organisationMembers } from "@/db/schema";
import {
  ACTIVE_ORGANISATION_COOKIE,
  getCurrentUser,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  organisationId: z.string().uuid(),
});

/**
 * Sets the active organisation preference for the signed-in user. The
 * cookie is only a UI preference; every query still checks membership
 * server-side.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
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

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }

  const db = getDb();
  const [membership] = await db
    .select({ id: organisationMembers.id })
    .from(organisationMembers)
    .where(
      and(
        eq(organisationMembers.userId, user.id),
        eq(organisationMembers.organisationId, parsed.data.organisationId),
      ),
    )
    .limit(1);
  if (!membership) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACTIVE_ORGANISATION_COOKIE, parsed.data.organisationId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
