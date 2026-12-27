import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ProjectNotFoundError,
  reviewProject,
} from "@/db/services/projects";
import { PROJECT_REVIEW_DECISIONS } from "@/lib/projects";
import { canApproveEvents } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const reviewSchema = z.object({
  organisationId: z.string().uuid(),
  decision: z.enum(PROJECT_REVIEW_DECISIONS),
  reason: z.string().trim().max(500).optional(),
  prismPayload: z
    .record(z.unknown())
    .refine((value) => JSON.stringify(value).length <= 8000, {
      message: "Review assistance payload is too large.",
    })
    .optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid project id." }, { status: 400 });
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
  const parsed = reviewSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review details." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canApproveEvents(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot review projects." },
      { status: 403 },
    );
  }
  try {
    const result = await reviewProject({
      organisationId: parsed.data.organisationId,
      actorUserId: user.id,
      submissionId: id,
      decision: parsed.data.decision,
      reason: parsed.data.reason ?? null,
      prismPayload: parsed.data.prismPayload ?? null,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ProjectNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
