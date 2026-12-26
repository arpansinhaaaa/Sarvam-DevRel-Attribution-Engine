import type { Metadata } from "next";
import LoginForm from "@/components/login-form";
import { isGoogleAuthConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return <LoginForm googleEnabled={isGoogleAuthConfigured()} />;
}
