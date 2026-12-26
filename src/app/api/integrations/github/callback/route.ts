import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { saveGitHubConnection } from "@/db/services/github";
import { getServerEnv } from "@/lib/env";
import { captureException } from "@/lib/error-tracking";
import { getRequestId } from "@/lib/request-id";
import {
  exchangeGitHubCode,
  fetchGitHubUser,
  getGitHubRedirectUri,
  GITHUB_SCOPES,
  isGitHubConfigured,
  isValidOAuthState,
} from "@/lib/github";
import { canManageIntegrations } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  if (error) {
    return NextResponse.redirect(
      new URL(
        `/app/integrations/github?error=${encodeURIComponent(error)}`,
        request.url,
      ),
    );
  }

  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";
  const cookieStore = await cookies();
  const cookieState = cookieStore.get("github_oauth_state")?.value;
  const organisationId = cookieStore.get("github_oauth_org")?.value;

  if (organisationId && !isUuid(organisationId)) {
    return NextResponse.json(
      { error: "Invalid organisation." },
      { status: 400 },
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (
    !code ||
    !organisationId ||
    !isValidOAuthState(cookieState, state)
  ) {
    return NextResponse.redirect(
      new URL("/app/integrations/github?error=invalid_state", request.url),
    );
  }

  const access = await getOrganisationAccess(user.id, organisationId);
  if (
    !access ||
    access.role === "ambassador" ||
    !canManageIntegrations(access.role)
  ) {
    return NextResponse.redirect(
      new URL("/app/integrations/github?error=forbidden", request.url),
    );
  }
  if (!isGitHubConfigured()) {
    return NextResponse.redirect(
      new URL("/app/integrations/github?error=not_configured", request.url),
    );
  }

  try {
    const env = getServerEnv();
    const token = await exchangeGitHubCode({
      clientId: env.GITHUB_CLIENT_ID ?? "",
      clientSecret: env.GITHUB_CLIENT_SECRET ?? "",
      code,
      redirectUri: getGitHubRedirectUri(env.APP_URL),
    });
    const githubUser = await fetchGitHubUser(token);
    await saveGitHubConnection({
      organisationId,
      actorUserId: user.id,
      accessToken: token,
      githubUser,
      scopes: [...GITHUB_SCOPES],
    });
    const response = NextResponse.redirect(
      new URL("/app/integrations/github?connected=1", request.url),
    );
    response.cookies.delete("github_oauth_state");
    response.cookies.delete("github_oauth_org");
    return response;
  } catch (callbackError) {
    captureException(callbackError, {
      route: "GET /api/integrations/github/callback",
      requestId: getRequestId(request.headers),
    });
    return NextResponse.redirect(
      new URL("/app/integrations/github?error=oauth_failed", request.url),
    );
  }
}
