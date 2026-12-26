import type { Metadata } from "next";
import { PublicShell } from "@/components/public-shell";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <PublicShell footer="BuildTrail · Evidence-backed developer programme analytics · Built with Sarvam AI">
      {children}
    </PublicShell>
  );
}
