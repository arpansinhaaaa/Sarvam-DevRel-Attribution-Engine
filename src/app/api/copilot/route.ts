import { NextResponse } from "next/server";
import { z } from "zod";
import { answerCopilotQuestion } from "@/db/services/copilot";
import { captureException } from "@/lib/error-tracking";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestId } from "@/lib/request-id";
import { canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  organisationId: z.string().uuid(),
  question: z.string().trim().min(3).max(500),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`copilot:${user.id}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many questions. Wait a minute and try again." },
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

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Ask a question between 3 and 500 characters." },
      { status: 400 },
    );
  }

  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }

  try {
    const result = await answerCopilotQuestion({
      organisationId: parsed.data.organisationId,
      question: parsed.data.question,
      actorUserId: user.id,
    });
    return NextResponse.json(result);
  } catch (error) {
    captureException(error, {
      route: "POST /api/copilot",
      requestId: getRequestId(request.headers),
      userId: user.id,
    });
    return NextResponse.json(
      { error: "Could not answer the question right now." },
      { status: 500 },
    );
  }
}
