import { NextResponse } from "next/server";
import { z } from "zod";
import {
  GitHubNotFoundError,
  syncLinkedRepository,
} from "@/db/services/github";
import { captureException } from "@/lib/error-tracking";
import { canManageIntegrations } from "@/lib/rbac";
import { getRequestId } from "@/lib/request-id";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ organisationId: z.string().uuid() });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ repositoryId: string }> },
) {
  const { repositoryId } = await params;
  if (!isUuid(repositoryId)) {
    return NextResponse.json(
      { error: "Invalid repository id." },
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
      { error: "Invalid sync request." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageIntegrations(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot sync repositories." },
      { status: 403 },
    );
  }
  try {
    const result = await syncLinkedRepository({
      organisationId: parsed.data.organisationId,
      repositoryId,
      actorUserId: user.id,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof GitHubNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    captureException(error, {
      route: "POST /api/github/repositories/[repositoryId]/sync",
      requestId: getRequestId(request.headers),
    });
    return NextResponse.json(
      { error: "Could not sync repository activity." },
      { status: 502 },
    );
  }
}
