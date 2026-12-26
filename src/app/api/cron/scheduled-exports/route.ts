import { NextResponse } from "next/server";
import { runDueScheduledExports } from "@/db/services/scheduled-exports";
import {
  cronUnauthorizedResponse,
  isAuthorizedCronRequest,
} from "@/lib/cron-auth";
import { recordCronFailure, recordCronSuccess } from "@/lib/cron-run";
import { captureException } from "@/lib/error-tracking";
import { getRequestId } from "@/lib/request-id";

export const dynamic = "force-dynamic";

/**
 * Scheduled exports job. Builds every due export and emails it to the
 * configured recipients. Each export is isolated so one failure does not
 * stop the rest.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return cronUnauthorizedResponse();
  }
  const startedAt = new Date();
  try {
    const result = await runDueScheduledExports();
    await recordCronSuccess("scheduled-exports", startedAt, {
      due: result.due,
      failed: result.results.filter((item) => !item.ok).length,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    await recordCronFailure("scheduled-exports", startedAt, error);
    captureException(error, {
      route: "GET /api/cron/scheduled-exports",
      requestId: getRequestId(request.headers),
    });
    return NextResponse.json(
      { ok: false, error: "Scheduled exports cron failed." },
      { status: 500 },
    );
  }
}
