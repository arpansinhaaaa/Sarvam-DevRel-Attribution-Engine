import type { Metadata } from "next";
import LoginForm from "@/components/login-form";
import { isGoogleAuthConfigured } from "@/lib/auth";
import { isSafeRedirectPath } from "@/lib/campaigns";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const nextPath =
    typeof next === "string" && isSafeRedirectPath(next) ? next : null;
  return (
    <LoginForm
      googleEnabled={isGoogleAuthConfigured()}
      nextPath={nextPath}
    />
  );
}
