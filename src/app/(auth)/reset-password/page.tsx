import type { Metadata } from "next";
import ResetPasswordForm from "@/components/reset-password-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reset password",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  return (
    <ResetPasswordForm
      token={typeof token === "string" && token.length > 0 ? token : null}
      initialError={
        typeof error === "string" && error.length > 0
          ? "This reset link is invalid or expired. Request a new one."
          : null
      }
    />
  );
}
