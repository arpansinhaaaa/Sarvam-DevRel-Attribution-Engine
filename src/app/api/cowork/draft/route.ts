import { NextResponse } from "next/server";
import { z } from "zod";
import { draftWeeklyReportWithCowork } from "@/db/services/cowork-draft";
import { captureException } from "@/lib/error-tracking";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestId } from "@/lib/request-id";
import { canExportData } from "@/lib/rbac";
import { CoworkError, isCoworkConfigured } from "@/lib/sarvam/cowork-agent";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  organisationId: z.string().uuid(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`cowork-draft:${user.id}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many CoWork drafts. Wait a minute and try again." },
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
      { error: "Choose an organisation." },
      { status: 400 },
    );
  }

  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || !canExportData(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot draft reports for this organisation." },
      { status: 403 },
    );
  }

  if (!isCoworkConfigured()) {
    return NextResponse.json(
      {
        error:
          "CoWork is not configured. Add SARVAM_API_KEY and SARVAM_COWORK_AGENT_ID to .env.local.",
      },
      { status: 503 },
    );
  }

  try {
    const result = await draftWeeklyReportWithCowork({
      organisationId: parsed.data.organisationId,
      actorUserId: user.id,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof CoworkError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status >= 400 && error.status < 600 ? error.status : 502 },
      );
    }
    captureException(error, {
      route: "POST /api/cowork/draft",
      requestId: getRequestId(request.headers),
      userId: user.id,
    });
    return NextResponse.json(
      { error: "Could not draft the weekly report with CoWork." },
      { status: 502 },
    );
  }
}
