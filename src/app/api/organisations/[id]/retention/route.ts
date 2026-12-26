import { NextResponse } from "next/server";
import {
  applyRetentionPolicy,
  getRetentionPolicy,
} from "@/db/services/retention";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canDeleteData } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid organisation id." },
      { status: 400 },
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `organisation-retention:${user.id}`,
    5,
    60_000,
    "Too many retention requests. Try again shortly.",
  );
  if (limited) return limited;

  const access = await getOrganisationAccess(user.id, id);
  if (!access || !canDeleteData(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot run the retention policy." },
      { status: 403 },
    );
  }

  const result = await applyRetentionPolicy({
    organisationId: id,
    actorUserId: user.id,
    policy: getRetentionPolicy(),
  });
  return NextResponse.json(result);
}
