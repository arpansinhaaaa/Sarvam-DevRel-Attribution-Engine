import { NextResponse } from "next/server";
import { z } from "zod";
import { disconnectGitHub } from "@/db/services/github";
import { canManageIntegrations } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ organisationId: z.string().uuid() });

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
      { error: "Invalid disconnect request." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageIntegrations(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot disconnect GitHub." },
      { status: 403 },
    );
  }
  await disconnectGitHub({
    organisationId: parsed.data.organisationId,
    actorUserId: user.id,
  });
  return NextResponse.json({ ok: true });
}
