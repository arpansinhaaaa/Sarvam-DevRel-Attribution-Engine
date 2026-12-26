import { NextResponse } from "next/server";
import { z } from "zod";
import {
  cancelEvent,
  completeEvent,
  EventNotFoundError,
  EventWorkflowError,
  getEventDetail,
  reviewEvent,
  submitEvent,
} from "@/db/services/events";
import {
  canApproveEvents,
  canManageProgramme,
  canViewAnalytics,
} from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  organisationId: z.string().uuid(),
  action: z.enum([
    "submit",
    "approve",
    "reject",
    "request_changes",
    "complete",
    "cancel",
  ]),
  reason: z.string().trim().max(500).optional(),
});

export async function GET(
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
  if (access.role !== "ambassador" && !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot view events." },
      { status: 403 },
    );
  }

  try {
    const event = await getEventDetail({
      organisationId,
      eventId: id,
      ambassadorId: access.ambassadorId,
    });
    return NextResponse.json({ event });
  } catch (error) {
    if (error instanceof EventNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}

export async function PATCH(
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

  const parsed = patchSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid event action." },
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

  const isAmbassador = access.role === "ambassador";
  const { action, reason, organisationId } = parsed.data;

  try {
    if (action === "submit") {
      if (!isAmbassador || !access.ambassadorId) {
        return NextResponse.json(
          { error: "Only the organising ambassador can submit an event." },
          { status: 403 },
        );
      }
      await submitEvent({
        organisationId,
        eventId: id,
        actorUserId: user.id,
        actorAmbassadorId: access.ambassadorId,
      });
    } else if (action === "cancel") {
      if (!isAmbassador && !canManageProgramme(access.role)) {
        return NextResponse.json(
          { error: "Your role cannot cancel events." },
          { status: 403 },
        );
      }
      await cancelEvent({
        organisationId,
        eventId: id,
        actorUserId: user.id,
        actorAmbassadorId: access.ambassadorId,
        reason: reason ?? null,
      });
    } else {
      if (isAmbassador || !canApproveEvents(access.role)) {
        return NextResponse.json(
          { error: "Your role cannot review or complete events." },
          { status: 403 },
        );
      }
      if (action === "complete") {
        await completeEvent({
          organisationId,
          eventId: id,
          actorUserId: user.id,
        });
      } else {
        await reviewEvent({
          organisationId,
          eventId: id,
          reviewerUserId: user.id,
          decision: action,
          reason: reason ?? null,
        });
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof EventNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof EventWorkflowError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
