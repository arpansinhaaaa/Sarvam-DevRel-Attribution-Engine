import Link from "next/link";
import { redirect } from "next/navigation";
import OrganisationSwitcher from "@/components/organisation-switcher";
import SignOutButton from "@/components/sign-out-button";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

/**
 * Main DevRel workspace navigation. Only finished sections are linked;
 * planned sections are visible but disabled, so nothing links to an
 * unfinished page.
 */
const navigation: Array<{ label: string; href?: string }> = [
  { label: "Overview", href: "/app" },
  { label: "Ambassadors", href: "/app/ambassadors" },
  { label: "Journeys", href: "/app/journeys" },
  { label: "Evidence Graph", href: "/app/evidence-graph" },
  { label: "Events", href: "/app/events" },
  { label: "Campaigns", href: "/app/campaigns" },
  { label: "Leaderboards", href: "/app/leaderboards" },
  { label: "Geography", href: "/app/geography" },
  { label: "Analytics", href: "/app/analytics" },
  { label: "AI Insights", href: "/app/insights" },
  { label: "Reports", href: "/app/reports" },
  { label: "Integrations", href: "/app/integrations" },
  { label: "Settings", href: "/app/settings" },
];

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

  return (
    <div className="flex min-h-screen bg-white">
      <aside className="hidden w-60 shrink-0 border-r border-neutral-200 bg-neutral-50 px-4 py-6 md:block">
        <p className="px-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
          DevRel workspace
        </p>
        <div className="mt-3 px-2">
          <OrganisationSwitcher
            memberships={context.memberships.map((membership) => ({
              organisationId: membership.organisationId,
              organisationName: membership.organisationName,
              role: membership.role,
            }))}
            activeOrganisationId={activeMembership?.organisationId ?? ""}
          />
        </div>
        <nav className="mt-4 space-y-1">
          {navigation.map((item) =>
            item.href ? (
              <Link
                key={item.label}
                href={item.href}
                className="block rounded-md px-2 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-200"
              >
                {item.label}
              </Link>
            ) : (
              <span
                key={item.label}
                title="Coming in a later build unit"
                className="block cursor-not-allowed rounded-md px-2 py-1.5 text-sm text-neutral-400"
              >
                {item.label}
              </span>
            ),
          )}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-neutral-200 px-6 py-3">
          <span className="text-sm font-medium text-neutral-700">
            DevRel Attribution Engine
          </span>
          <SignOutButton />
        </header>
        <main className="flex-1 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
