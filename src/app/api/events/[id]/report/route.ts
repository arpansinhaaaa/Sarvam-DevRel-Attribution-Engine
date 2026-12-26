import { NextResponse } from "next/server";
import { z } from "zod";
import {
  EventNotFoundError,
  EventValidationError,
  EventWorkflowError,
  reviewEventReport,
  submitEventReport,
} from "@/db/services/events";
import { canApproveEvents, canManageProgramme } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { httpUrlSchema, isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const evidenceSchema = z
  .object({
    agendaUrl: httpUrlSchema.optional(),
    photosUrls: z.array(httpUrlSchema).max(20).optional(),
    eventPageUrl: httpUrlSchema.optional(),
    attendanceExportUrl: httpUrlSchema.optional(),
    slidesUrl: httpUrlSchema.optional(),
    recordingUrl: httpUrlSchema.optional(),
    reportUrl: httpUrlSchema.optional(),
    projectLinks: z.array(httpUrlSchema).max(20).optional(),
  })
  .optional();

const submitReportSchema = z.object({
  organisationId: z.string().uuid(),
  attendanceCount: z.number().int().min(0).max(1_000_000),
  newDevelopersCount: z.number().int().min(0).max(1_000_000),
  activatedDevelopersCount: z.number().int().min(0).max(1_000_000),
  projectSubmissionsCount: z.number().int().min(0).max(1_000_000),
  verifiedProjectsCount: z.number().int().min(0).max(1_000_000),
  reportText: z.string().trim().max(5000).optional(),
  lessonsLearned: z.string().trim().max(5000).optional(),
  evidence: evidenceSchema,
});

const reviewReportSchema = z.object({
  organisationId: z.string().uuid(),
  decision: z.enum(["approve", "request_changes", "reject"]),
  reason: z.string().trim().max(500).optional(),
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

  const parsed = submitReportSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid event report details." },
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
  if (!isAmbassador && !canManageProgramme(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot submit event reports." },
      { status: 403 },
    );
  }

  try {
    const result = await submitEventReport({
      organisationId: parsed.data.organisationId,
      eventId: id,
      actorUserId: user.id,
      actorAmbassadorId: access.ambassadorId,
      attendanceCount: parsed.data.attendanceCount,
      newDevelopersCount: parsed.data.newDevelopersCount,
      activatedDevelopersCount: parsed.data.activatedDevelopersCount,
      projectSubmissionsCount: parsed.data.projectSubmissionsCount,
      verifiedProjectsCount: parsed.data.verifiedProjectsCount,
      reportText: parsed.data.reportText ?? null,
      lessonsLearned: parsed.data.lessonsLearned ?? null,
      evidence: parsed.data.evidence ?? null,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof EventNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (
      error instanceof EventWorkflowError ||
      error instanceof EventValidationError
    ) {
      return NextResponse.json({ error: error.message }, { status: 409 });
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

  const parsed = reviewReportSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid report review decision." },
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
  if (access.role === "ambassador" || !canApproveEvents(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot review event reports." },
      { status: 403 },
    );
  }

  try {
    await reviewEventReport({
      organisationId: parsed.data.organisationId,
      eventId: id,
      reviewerUserId: user.id,
      decision: parsed.data.decision,
      reason: parsed.data.reason ?? null,
    });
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
