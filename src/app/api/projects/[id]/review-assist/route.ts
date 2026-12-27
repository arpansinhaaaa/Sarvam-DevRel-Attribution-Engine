import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getProjectSubmission,
  hasLinkedGithubRepository,
  ProjectNotFoundError,
} from "@/db/services/projects";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canApproveEvents } from "@/lib/rbac";
import { buildProjectReviewAssistance } from "@/lib/sarvam/project-review";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  organisationId: z.string().uuid(),
});

/**
 * Draft review assistance for a project submission. Prism classifies the
 * submission and checks evidence completeness when Sarvam is configured;
 * otherwise the deterministic draft is returned and labelled as such.
 * A human reviewer always makes the final decision.
 */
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
  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review assistance request." },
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
  const limited = await enforceRateLimit(
    `project-review-assist:${user.id}`,
    20,
    60_000,
    "Too many review assistance requests. Try again shortly.",
  );
  if (limited) return limited;

  try {
    const submission = await getProjectSubmission({
      organisationId: parsed.data.organisationId,
      submissionId: id,
    });
    const hasLinkedGithub = await hasLinkedGithubRepository({
      organisationId: parsed.data.organisationId,
      participantId: submission.participantId,
      repositoryUrl: submission.repositoryUrl,
    });
    const assistance = await buildProjectReviewAssistance({
      repositoryUrl: submission.repositoryUrl,
      demoUrl: submission.demoUrl,
      description: submission.description,
      status: submission.status,
      previousReviewCount: submission.reviews.length,
      hasLinkedGithubRepository: hasLinkedGithub,
    });
    return NextResponse.json({ assistance });
  } catch (error) {
    if (error instanceof ProjectNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
