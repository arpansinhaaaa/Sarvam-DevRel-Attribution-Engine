import { NextResponse } from "next/server";
import {
  runRetentionCleanupCron,
  runScoreSnapshotCron,
} from "@/db/services/cron";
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
 * Daily scheduled job. Stores score snapshots first, then applies the
 * retention policy, so snapshots include data that cleanup is about to
 * remove. Both steps are isolated per organisation.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return cronUnauthorizedResponse();
  }
  const startedAt = new Date();
  try {
    const snapshots = await runScoreSnapshotCron();
    const retention = await runRetentionCleanupCron();
    const scheduledExports = await runDueScheduledExports();
    await recordCronSuccess("daily", startedAt, {
      organisations: snapshots.organisations,
      stored: snapshots.stored,
      deleted: retention.deleted,
      scheduledExports: scheduledExports.due,
    });
    return NextResponse.json({
      ok: true,
      snapshots,
      retention,
      scheduledExports,
    });
  } catch (error) {
    await recordCronFailure("daily", startedAt, error);
    captureException(error, {
      route: "GET /api/cron/daily",
      requestId: getRequestId(request.headers),
    });
    return NextResponse.json(
      { ok: false, error: "Daily cron failed." },
      { status: 500 },
    );
  }
}
