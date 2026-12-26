import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AmbassadorNav from "@/components/ambassador-nav";
import { BrandLink } from "@/components/public-shell";
import ScrollRestoration from "@/components/scroll-restoration";
import SignOutButton from "@/components/sign-out-button";
import {
  getUiStrings,
  resolveUiLocale,
  UI_LANGUAGE_COOKIE,
} from "@/lib/i18n/dictionary";
import { getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** BuildTrail ambassador workspace shell. */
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
  const cookieStore = await cookies();
  const locale = resolveUiLocale(cookieStore.get(UI_LANGUAGE_COOKIE)?.value);
  const uiStrings = getUiStrings(locale);

  return (
    <div className="min-h-screen bg-surface-muted">
      <ScrollRestoration />
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-4">
            <BrandLink href="/ambassador" subtitle={uiStrings.workspace} />
            <AmbassadorNav
              labels={{
                home: uiStrings.home,
                events: uiStrings.events,
                profile: uiStrings.profile,
              }}
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-ink-muted sm:inline">
              {context.user.name}
            </span>
            <SignOutButton labels={{ signOut: uiStrings.signOut }} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
