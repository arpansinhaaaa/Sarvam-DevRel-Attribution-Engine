import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAmbassadorInvite, InviteError } from "@/db/services/ambassadors";
import { getAuth } from "@/lib/auth";
import { getServerEnv } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { canManageAmbassadors } from "@/lib/rbac";
import type { OrganisationRole } from "@/lib/rbac";
import { requireOrganisationRole } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const inviteSchema = z.object({
  organisationId: z.string().uuid(),
  email: z.string().trim().email().max(200),
  displayName: z.string().trim().min(1).max(100).optional(),
});

export async function POST(request: Request) {
  const session = await getAuth().api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`invite-create:${session.user.id}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many invitations. Wait a minute and try again." },
      { status: 429 },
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

  const parsed = inviteSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid email address is required." },
      { status: 400 },
    );
  }

  let role: OrganisationRole | undefined;
  try {
    role = await requireOrganisationRole(
      session.user.id,
      parsed.data.organisationId,
    );
  } catch {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }
  if (!role || !canManageAmbassadors(role)) {
    return NextResponse.json(
      { error: "Your role cannot invite ambassadors." },
      { status: 403 },
    );
  }

  try {
    const result = await createAmbassadorInvite({
      organisationId: parsed.data.organisationId,
      invitedByUserId: session.user.id,
      email: parsed.data.email,
      displayName: parsed.data.displayName ?? null,
      appUrl: getServerEnv().APP_URL,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof InviteError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
