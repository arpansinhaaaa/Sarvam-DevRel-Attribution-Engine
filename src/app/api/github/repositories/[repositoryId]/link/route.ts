import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getGitHubAccessToken,
  getGitHubConnection,
  GitHubNotFoundError,
  ingestRepositoryActivity,
  linkGitHubRepository,
  unlinkGitHubRepository,
} from "@/db/services/github";
import {
  DEMO_GITHUB_REPOSITORIES,
  fetchGitHubRepository,
} from "@/lib/github";
import { captureException } from "@/lib/error-tracking";
import { canManageIntegrations } from "@/lib/rbac";
import { getRequestId } from "@/lib/request-id";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const linkSchema = z.object({
  organisationId: z.string().uuid(),
  fullName: z.string().trim().min(1).max(200),
  participantId: z.string().uuid().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ repositoryId: string }> },
) {
  const { repositoryId } = await params;
  // The link route accepts a GitHub repository id (numeric or demo id) or a
  // linked repository UUID, but never an arbitrary string.
  const isKnownDemoRepository = DEMO_GITHUB_REPOSITORIES.some(
    (repo) => repo.id === repositoryId,
  );
  const isNumericGitHubId = /^\d{1,30}$/.test(repositoryId);
  if (!isUuid(repositoryId) && !isKnownDemoRepository && !isNumericGitHubId) {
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
  const parsed = linkSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid repository link request." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageIntegrations(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot link repositories." },
      { status: 403 },
    );
  }

  const connection = await getGitHubConnection(parsed.data.organisationId);
  if (!connection) {
    return NextResponse.json(
      { error: "Connect GitHub before linking a repository." },
      { status: 409 },
    );
  }

  try {
    let repository;
    if (connection.demo) {
      repository = DEMO_GITHUB_REPOSITORIES.find(
        (repo) =>
          repo.id === repositoryId || repo.fullName === parsed.data.fullName,
      );
      if (!repository) {
        return NextResponse.json(
          { error: "Demo repository not found." },
          { status: 400 },
        );
      }
    } else {
      const token = await getGitHubAccessToken(parsed.data.organisationId);
      if (!token) {
        return NextResponse.json(
          { error: "GitHub is not connected with a live token." },
          { status: 409 },
        );
      }
      repository = await fetchGitHubRepository(token, parsed.data.fullName);
    }

    const linked = await linkGitHubRepository({
      organisationId: parsed.data.organisationId,
      integrationId: connection.integrationId,
      actorUserId: user.id,
      repository,
      participantId: parsed.data.participantId ?? null,
    });
    const activity = await ingestRepositoryActivity({
      organisationId: parsed.data.organisationId,
      integrationId: connection.integrationId,
      repository,
      participantId: parsed.data.participantId ?? null,
      demo: connection.demo,
    });
    return NextResponse.json(
      { id: linked.id, ...activity },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof GitHubNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    captureException(error, {
      route: "POST /api/github/repositories/[repositoryId]/link",
      requestId: getRequestId(request.headers),
    });
    return NextResponse.json(
      { error: "Could not link the repository." },
      { status: 502 },
    );
  }
}

export async function DELETE(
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
  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !z.string().uuid().safeParse(organisationId).success) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(user.id, organisationId);
  if (!access || access.role === "ambassador" || !canManageIntegrations(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot unlink repositories." },
      { status: 403 },
    );
  }
  try {
    await unlinkGitHubRepository({
      organisationId,
      repositoryId,
      actorUserId: user.id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof GitHubNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
