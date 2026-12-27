/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LanguageSwitcher from "@/components/language-switcher";
import NotificationBell from "@/components/notification-bell";
import OrganisationSwitcher from "@/components/organisation-switcher";
import ProductTour from "@/components/product-tour";
import ScrollRestoration from "@/components/scroll-restoration";
import SignOutButton from "@/components/sign-out-button";
import { Icon } from "@/components/ui-icons";
import WorkspaceBreadcrumb from "@/components/workspace-breadcrumb";
import {
  MobileNav,
  SidebarNav,
  type WorkspaceNavItem,
} from "@/components/workspace-nav";
import { hasSimulatedData } from "@/db/services/telemetry";
import { normalizeAccentColor } from "@/lib/branding";
import {
  getUiStrings,
  NAV_LABELS,
  resolveUiLocale,
  UI_LANGUAGE_COOKIE,
} from "@/lib/i18n/dictionary";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";
import {
  shouldShowTour,
  TOUR_COMPLETED_COOKIE,
  TOUR_PENDING_COOKIE,
} from "@/lib/tour";
import { APP_VERSION } from "@/lib/version";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Main BuildTrail workspace navigation. Every linked section is finished;
 * planned sections are added here only when their page exists. Labels are
 * translated from the UI language cookie.
 */
function buildNavigation(labels: Record<string, string>): WorkspaceNavItem[] {
  return [
    { label: labels.overview, href: "/app", icon: "overview" },
    { label: labels.ambassadors, href: "/app/ambassadors", icon: "ambassadors" },
    { label: labels.journeys, href: "/app/journeys", icon: "journeys" },
    { label: labels.graph, href: "/app/evidence-graph", icon: "graph" },
    { label: labels.referrals, href: "/app/referrals", icon: "graph" },
    { label: labels.events, href: "/app/events", icon: "events" },
    { label: labels.campaigns, href: "/app/campaigns", icon: "campaigns" },
    { label: labels.projects, href: "/app/projects", icon: "projects" },
    { label: labels.leaderboards, href: "/app/leaderboards", icon: "leaderboards" },
    { label: labels.geography, href: "/app/geography", icon: "geography" },
    { label: labels.analytics, href: "/app/analytics", icon: "analytics" },
    { label: labels.insights, href: "/app/insights", icon: "insights" },
    { label: labels.assistant, href: "/app/assistant", icon: "assistant" },
    { label: labels.translate, href: "/app/translate", icon: "translate" },
    { label: labels.documents, href: "/app/documents", icon: "documents" },
    { label: labels.voice, href: "/app/voice-agent", icon: "voice" },
    { label: labels.studio, href: "/app/content-studio", icon: "studio" },
    { label: labels.reports, href: "/app/reports", icon: "reports" },
    { label: labels.integrations, href: "/app/integrations", icon: "integrations" },
    { label: labels.settings, href: "/app/settings", icon: "settings" },
  ];
}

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
  const cookieStore = await cookies();
  const locale = resolveUiLocale(cookieStore.get(UI_LANGUAGE_COOKIE)?.value);
  const showTour = shouldShowTour({
    pending: cookieStore.get(TOUR_PENDING_COOKIE)?.value === "1",
    completed: cookieStore.get(TOUR_COMPLETED_COOKIE)?.value === "1",
  });
  const navigation = buildNavigation(NAV_LABELS[locale]);
  const uiStrings = getUiStrings(locale);
  const breadcrumbLabels = Object.fromEntries(
    navigation.map((item) => [item.href, item.label]),
  );
  let demoData = false;
  if (activeMembership) {
    try {
      demoData = await hasSimulatedData(activeMembership.organisationId);
    } catch {
      demoData = false;
    }
  }
  const accentColor = normalizeAccentColor(activeMembership?.accentColor);
  const logoDataUrl = activeMembership?.logoDataUrl ?? null;
  const brandStyle = accentColor
    ? ({
        "--accent-1": accentColor,
        "--color-brand": accentColor,
        "--color-brand-soft": `color-mix(in srgb, ${accentColor} 10%, var(--ds-surface))`,
        "--color-brand-hover": `color-mix(in srgb, ${accentColor} 88%, black)`,
        "--color-focus": accentColor,
        "--color-brand-icon": accentColor,
      } as React.CSSProperties)
    : undefined;

  return (
    <div
      lang={locale}
      className="flex min-h-screen bg-surface-muted"
      style={brandStyle}
    >
      <ScrollRestoration />
      <ProductTour initialOpen={showTour} />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ink focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-surface"
      >
        Skip to content
      </a>

      <aside className="app-chrome hidden w-64 shrink-0 border-r border-border bg-surface px-4 py-5 md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-y-auto">
        <Link
          href="/app"
          className="flex min-h-11 items-center gap-2.5 rounded-control px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <img
            src={logoDataUrl ?? "/favicon.png"}
            alt=""
            width={32}
            height={32}
            className="size-8 shrink-0 rounded-lg object-contain"
          />
          <span className="min-w-0">
            <span className="block truncate font-heading text-[17px] leading-tight font-bold tracking-[-0.04em] text-ink">
              BuildTrail
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              {uiStrings.workspace}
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
            labels={{ organisation: uiStrings.organisation }}
          />
        </div>

        <SidebarNav items={navigation} labels={uiStrings} />

        <div className="mt-auto border-t border-border pt-4">
          <Link
            href="/app/settings"
            className="mb-3 flex min-h-14 items-center gap-2.5 rounded-xl border border-border bg-linear-to-br from-chart-soft to-highlight-soft px-2.5 text-left text-sm font-semibold text-ink hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Icon name="layers" size={20} tone="inherit" />
            <span className="flex-1">{uiStrings.organisationSetup}</span>
            <Icon name="chevron" size={20} tone="inherit" />
          </Link>
          <div className="mb-3">
            <LanguageSwitcher
              current={locale}
              labels={{ language: uiStrings.language }}
            />
          </div>
          <div className="flex items-center gap-2.5 px-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-xs font-semibold text-ink">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-ink">
                {context.user.name}
              </span>
              <span className="block truncate text-xs text-ink-muted">
                {context.user.email}
              </span>
            </span>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="app-chrome sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-surface/85 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <MobileNav items={navigation} labels={uiStrings} />
            <Link
              href="/app"
              className="flex min-h-11 items-center gap-2 rounded-control text-sm font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:hidden"
            >
              <img
                src={logoDataUrl ?? "/favicon.png"}
                alt=""
                width={28}
                height={28}
                className="size-7 shrink-0 rounded-lg object-contain"
              />
              BuildTrail
            </Link>
            <span className="hidden truncate text-sm font-medium text-ink-muted md:inline">
              {activeMembership?.organisationName ?? "BuildTrail workspace"}
            </span>
            <div className="hidden md:block">
              <WorkspaceBreadcrumb
                workspaceLabel={uiStrings.workspace}
                labels={breadcrumbLabels}
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            {demoData ? (
              <span className="hidden items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-indigo sm:inline-flex">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-brand"
                />
                {uiStrings.demoData}
              </span>
            ) : null}
            {activeMembership ? (
              <NotificationBell
                organisationId={activeMembership.organisationId}
                role={activeMembership.role}
                labels={{
                  notifications: uiStrings.notifications,
                  markAllRead: uiStrings.markAllRead,
                  noNotifications: uiStrings.noNotifications,
                  viewAllNotifications: uiStrings.viewAllNotifications,
                }}
              />
            ) : null}
            <div className="hidden sm:block">
              <LanguageSwitcher
                current={locale}
                labels={{ language: uiStrings.language }}
              />
            </div>
            <span className="hidden text-sm text-ink-muted sm:inline">
              {context.user.name}
            </span>
            <SignOutButton labels={{ signOut: uiStrings.signOut }} />
          </div>
        </header>
        <main id="main-content" className="app-main flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="app-chrome border-t border-border px-4 py-4 text-xs text-ink-muted sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Link href="/docs" className="hover:text-ink">
                {uiStrings.documentation}
              </Link>
              <Link href="/support" className="hover:text-ink">
                {uiStrings.support}
              </Link>
              <Link href="/status" className="hover:text-ink">
                {uiStrings.status}
              </Link>
            </div>
            <span>BuildTrail v{APP_VERSION}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
