import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AmbassadorNav from "@/components/ambassador-nav";
import ScrollRestoration from "@/components/scroll-restoration";
import SignOutButton from "@/components/sign-out-button";
import { getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AmbassadorLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const context = await getWorkspaceContextCached();
  if (!context) {
    redirect("/login");
  }
  if (!context.ambassador) {
    redirect("/app");
  }

  return (
    <div className="min-h-screen bg-surface-muted">
      <ScrollRestoration />
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Link href="/ambassador" className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-900 text-xs font-semibold text-white">
                A
              </span>
              <span className="hidden text-sm font-semibold tracking-tight text-neutral-900 sm:inline">
                Ambassador workspace
              </span>
            </Link>
            <AmbassadorNav />
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-neutral-600 sm:inline">
              {context.user.name}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
