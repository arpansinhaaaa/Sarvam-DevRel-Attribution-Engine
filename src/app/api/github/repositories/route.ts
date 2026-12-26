import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getGitHubAccessToken,
  getGitHubConnection,
} from "@/db/services/github";
import {
  DEMO_GITHUB_REPOSITORIES,
  fetchGitHubRepositories,
} from "@/lib/github";
import { captureException } from "@/lib/error-tracking";
import { canViewAnalytics } from "@/lib/rbac";
import { getRequestId } from "@/lib/request-id";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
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
  if (!access || access.role === "ambassador" || !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }

  const connection = await getGitHubConnection(organisationId);
  if (!connection) {
    return NextResponse.json({
      connected: false,
      demo: false,
      repositories: [],
    });
  }
  if (connection.demo) {
    return NextResponse.json({
      connected: true,
      demo: true,
      repositories: DEMO_GITHUB_REPOSITORIES,
    });
  }
  const token = await getGitHubAccessToken(organisationId);
  if (!token) {
    return NextResponse.json(
      { error: "GitHub is not connected with a live token." },
      { status: 409 },
    );
  }
  try {
    const repositories = await fetchGitHubRepositories(token);
    return NextResponse.json({
      connected: true,
      demo: false,
      repositories,
    });
  } catch (error) {
    captureException(error, {
      route: "GET /api/github/repositories",
      requestId: getRequestId(request.headers),
    });
    return NextResponse.json(
      { error: "Could not fetch repositories from GitHub." },
      { status: 502 },
    );
  }
}
