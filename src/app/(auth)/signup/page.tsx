import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SignupForm from "@/components/signup-form";
import { isGoogleAuthConfigured } from "@/lib/auth";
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
  searchParams: Promise<{ invite?: string }>;
}) {
  const { invite } = await searchParams;
  const inviteToken = typeof invite === "string" ? invite : null;
  const user = await getCurrentUser();
  if (user) {
    redirect(
      inviteToken ? `/invite/${encodeURIComponent(inviteToken)}` : "/app",
    );
  }
  return (
    <SignupForm
      inviteToken={inviteToken}
      googleEnabled={isGoogleAuthConfigured()}
    />
  );
}
