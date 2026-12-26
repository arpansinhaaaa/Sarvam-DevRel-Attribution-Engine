import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import OrganisationSwitcher from "@/components/organisation-switcher";
import ScrollRestoration from "@/components/scroll-restoration";
import SignOutButton from "@/components/sign-out-button";
import {
  MobileNav,
  SidebarNav,
  type WorkspaceNavItem,
} from "@/components/workspace-nav";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Main DevRel workspace navigation. Every linked section is finished;
 * planned sections are added here only when their page exists.
 */
const navigation: WorkspaceNavItem[] = [
  { label: "Overview", href: "/app", icon: "overview" },
  { label: "Ambassadors", href: "/app/ambassadors", icon: "ambassadors" },
  { label: "Journeys", href: "/app/journeys", icon: "journeys" },
  { label: "Evidence Graph", href: "/app/evidence-graph", icon: "graph" },
  { label: "Events", href: "/app/events", icon: "events" },
  { label: "Campaigns", href: "/app/campaigns", icon: "campaigns" },
  { label: "Projects", href: "/app/projects", icon: "projects" },
  { label: "Leaderboards", href: "/app/leaderboards", icon: "leaderboards" },
  { label: "Geography", href: "/app/geography", icon: "geography" },
  { label: "Analytics", href: "/app/analytics", icon: "analytics" },
  { label: "AI Insights", href: "/app/insights", icon: "insights" },
  { label: "Reports", href: "/app/reports", icon: "reports" },
  { label: "Integrations", href: "/app/integrations", icon: "integrations" },
  { label: "Settings", href: "/app/settings", icon: "settings" },
];

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const context = await getWorkspaceContextCached();
  if (!context) {
    redirect("/login");
  }
  if (context.memberships.length === 0 && context.ambassador) {
    redirect("/ambassador");
  }
  const activeMembership = await getActiveMembership(context);
  const initials = initialsFor(context.user.name);

  return (
    <div className="flex min-h-screen bg-surface-muted">
      <ScrollRestoration />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-neutral-900 focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      <aside className="hidden w-64 shrink-0 border-r border-neutral-200 bg-white px-4 py-5 md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-y-auto">
        <Link href="/app" className="flex items-center gap-2.5 px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white">
            D
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold tracking-tight text-neutral-900">
              DevRel Attribution
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-neutral-500">
              Workspace
            </span>
          </span>
        </Link>

        <div className="mt-5 px-2">
          <OrganisationSwitcher
            memberships={context.memberships.map((membership) => ({
              organisationId: membership.organisationId,
              organisationName: membership.organisationName,
              role: membership.role,
            }))}
            activeOrganisationId={activeMembership?.organisationId ?? ""}
          />
        </div>

        <SidebarNav items={navigation} />

        <div className="mt-auto border-t border-neutral-200 pt-4">
          <div className="flex items-center gap-2.5 px-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-xs font-semibold text-neutral-700">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-neutral-900">
                {context.user.name}
              </span>
              <span className="block truncate text-xs text-neutral-500">
                {context.user.email}
              </span>
            </span>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-neutral-200 bg-white/85 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <MobileNav items={navigation} />
            <Link
              href="/app"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight text-neutral-900 md:hidden"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-900 text-xs font-semibold text-white">
                D
              </span>
              DevRel Attribution
            </Link>
            <span className="hidden text-sm font-medium text-neutral-500 md:inline">
              {activeMembership?.organisationName ?? "DevRel workspace"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-neutral-600 sm:inline">
              {context.user.name}
            </span>
            <SignOutButton />
          </div>
        </header>
        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
