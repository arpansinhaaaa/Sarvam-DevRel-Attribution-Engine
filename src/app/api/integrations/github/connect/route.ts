import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import {
  buildGitHubAuthorizeUrl,
  generateOAuthState,
  getGitHubRedirectUri,
  isGitHubConfigured,
} from "@/lib/github";
import { canManageIntegrations } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !z.string().uuid().safeParse(organisationId).success) {
    return NextResponse.redirect(
      new URL("/app/integrations/github?error=invalid_organisation", request.url),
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

  const env = getServerEnv();
  const state = generateOAuthState();
  const authorizeUrl = buildGitHubAuthorizeUrl({
    clientId: env.GITHUB_CLIENT_ID ?? "",
    redirectUri: getGitHubRedirectUri(env.APP_URL),
    state,
  });
  const response = NextResponse.redirect(authorizeUrl);
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/api/integrations/github",
  };
  response.cookies.set("github_oauth_state", state, cookieOptions);
  response.cookies.set("github_oauth_org", organisationId, cookieOptions);
  return response;
}
