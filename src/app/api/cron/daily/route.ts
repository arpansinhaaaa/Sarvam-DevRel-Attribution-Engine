import { NextResponse } from "next/server";
import {
  runRetentionCleanupCron,
  runScoreSnapshotCron,
} from "@/db/services/cron";
import {
  cronUnauthorizedResponse,
  isAuthorizedCronRequest,
} from "@/lib/cron-auth";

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
  try {
    const snapshots = await runScoreSnapshotCron();
    const retention = await runRetentionCleanupCron();
    return NextResponse.json({ ok: true, snapshots, retention });
  } catch (error) {
    console.error("Daily cron failed", error);
    return NextResponse.json(
      { ok: false, error: "Daily cron failed." },
      { status: 500 },
    );
  }
}
