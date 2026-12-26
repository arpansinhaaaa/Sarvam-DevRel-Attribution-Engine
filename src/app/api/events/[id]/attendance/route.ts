import { NextResponse } from "next/server";
import { z } from "zod";
import {
  addAttendance,
  createParticipant,
  EventNotFoundError,
  EventValidationError,
  getEventDetail,
} from "@/db/services/events";
import { canManageProgramme } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    organisationId: z.string().uuid(),
    participantId: z.string().uuid().optional(),
    participant: z
      .object({
        displayName: z.string().trim().min(1).max(100).optional(),
        email: z.string().trim().email().max(200).optional(),
        externalSubjectId: z.string().trim().min(1).max(100).optional(),
      })
      .optional(),
    checkedInAt: z.string().datetime().optional(),
    method: z.enum(["qr", "organiser", "csv_import"]).optional(),
  })
  .refine((value) => value.participantId || value.participant, {
    message: "Provide a participantId or participant details.",
  });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid event id." }, { status: 400 });
  }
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
      { error: "Invalid attendance details." },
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
  if (access.role !== "ambassador" && !canManageProgramme(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot record attendance." },
      { status: 403 },
    );
  }

  try {
    await getEventDetail({
      organisationId: parsed.data.organisationId,
      eventId: id,
      ambassadorId: access.ambassadorId,
    });

    let participantId = parsed.data.participantId;
    if (!participantId) {
      const created = await createParticipant({
        organisationId: parsed.data.organisationId,
        displayName: parsed.data.participant?.displayName ?? null,
        emailProtected: parsed.data.participant?.email ?? null,
        externalSubjectId:
          parsed.data.participant?.externalSubjectId ?? null,
      });
      participantId = created.id;
    }

    const result = await addAttendance({
      organisationId: parsed.data.organisationId,
      eventId: id,
      participantId,
      checkedInAt: parsed.data.checkedInAt
        ? new Date(parsed.data.checkedInAt)
        : undefined,
      method: parsed.data.method ?? "organiser",
      verifiedByUserId: user.id,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof EventNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof EventValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
