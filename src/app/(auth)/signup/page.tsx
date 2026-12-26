import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SignupForm from "@/components/signup-form";
import { isGoogleAuthConfigured } from "@/lib/auth";
import { isSafeRedirectPath } from "@/lib/campaigns";
import { getCurrentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create your workspace",
};

/**
 * Signup entry point. With ?invite=token the new account accepts an
 * ambassador invitation instead of creating an organisation.
 */
export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string; next?: string }>;
}) {
  const { invite, next } = await searchParams;
  const inviteToken = typeof invite === "string" ? invite : null;
  const nextPath =
    typeof next === "string" && isSafeRedirectPath(next) ? next : null;
  const user = await getCurrentUser();
  if (user) {
    redirect(
      inviteToken
        ? `/invite/${encodeURIComponent(inviteToken)}`
        : nextPath ?? "/app",
    );
  }
  return (
    <SignupForm
      inviteToken={inviteToken}
      nextPath={nextPath}
      googleEnabled={isGoogleAuthConfigured()}
    />
  );
}
