import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ParticipantRemovalError,
  removeParticipant,
} from "@/db/services/participants";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canDeleteData } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const removalSchema = z.object({
  organisationId: z.string().uuid(),
  mode: z.enum(["delete", "anonymise"]),
});

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid participant id." },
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
    `participant-remove:${user.id}`,
    20,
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
  const parsed = removalSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid removal request." },
      { status: 400 },
    );
  }

  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || !canDeleteData(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot remove developers." },
      { status: 403 },
    );
  }

  try {
    const result = await removeParticipant({
      organisationId: parsed.data.organisationId,
      participantId: id,
      actorUserId: user.id,
      mode: parsed.data.mode,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ParticipantRemovalError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
