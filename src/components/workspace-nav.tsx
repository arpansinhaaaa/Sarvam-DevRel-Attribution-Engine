"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type WorkspaceNavItem = {
  label: string;
  href: string;
  icon: string;
};

const ICONS: Record<string, ReactNode> = {
  overview: (
    <path d="M3 10.5 10 4l7 6.5V17a1 1 0 0 1-1 1h-4v-5H8v5H4a1 1 0 0 1-1-1z" />
  ),
  ambassadors: (
    <>
      <circle cx="7" cy="7" r="2.5" />
      <path d="M2.5 16a4.5 4.5 0 0 1 9 0" />
      <circle cx="14" cy="8" r="2" />
      <path d="M12.5 16a3.5 3.5 0 0 1 5 0" />
    </>
  ),
  journeys: (
    <>
      <circle cx="5" cy="5" r="1.5" />
      <circle cx="15" cy="15" r="1.5" />
      <path d="M6.5 5H11a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h4.5" />
    </>
  ),
  graph: (
    <>
      <circle cx="5" cy="5" r="2" />
      <circle cx="15" cy="5" r="2" />
      <circle cx="10" cy="15" r="2" />
      <path d="M6.5 6.5 9 13M13.5 6.5 11 13M7 5h6" />
    </>
  ),
  events: (
    <>
      <rect x="3" y="5" width="14" height="12" rx="2" />
      <path d="M3 9h14M7 3v4M13 3v4" />
    </>
  ),
  campaigns: (
    <>
      <path d="M4 5h12l-2 4 2 4H4z" />
      <path d="M4 5v12" />
    </>
  ),
  projects: (
    <path d="M3 6a1 1 0 0 1 1-1h4l1.5 2H16a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
  ),
  leaderboards: <path d="M4 16V9M10 16V4M16 16v-5" />,
  geography: (
    <>
      <path d="M10 17s5-4.5 5-9a5 5 0 0 0-10 0c0 4.5 5 9 5 9z" />
      <circle cx="10" cy="8" r="1.8" />
    </>
  ),
  analytics: (
    <>
      <path d="M3 16h14" />
      <path d="M5 13l3-4 3 2 4-6" />
    </>
  ),
  insights: (
    <path d="M10 3l1.8 4.2L16 9l-4.2 1.8L10 15l-1.8-4.2L4 9l4.2-1.8z" />
  ),
  assistant: (
    <>
      <path d="M4 5h12a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H9l-3 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />
      <path d="M7 9h6M7 11.5h3" />
    </>
  ),
  translate: (
    <>
      <circle cx="10" cy="10" r="6.5" />
      <path d="M3.5 10h13M10 3.5c2 2 2 11 0 13M10 3.5c-2 2-2 11 0 13" />
    </>
  ),
  documents: (
    <>
      <path d="M6 3h5l3 3v11H6z" />
      <path d="M11 3v3h3M8.5 10h3M8.5 13h3" />
    </>
  ),
  voice: (
    <>
      <rect x="8" y="3" width="4" height="8" rx="2" />
      <path d="M5.5 9.5a4.5 4.5 0 0 0 9 0M10 14v3M7.5 17h5" />
    </>
  ),
  studio: (
    <>
      <path d="M4 16l1-4 8-8 3 3-8 8z" />
      <path d="M12 5l3 3" />
    </>
  ),
  reports: (
    <>
      <path d="M6 3h6l3 3v11H6z" />
      <path d="M9 10h4M9 13h4" />
    </>
  ),
  integrations: (
    <>
      <path d="M8 4v4M12 4v4M6 8h8v3a4 4 0 0 1-8 0z" />
      <path d="M10 15v2" />
    </>
  ),
  settings: (
    <>
      <circle cx="10" cy="10" r="2.5" />
      <path d="M10 3v2M10 15v2M3 10h2M15 10h2M5 5l1.5 1.5M13.5 13.5 15 15M15 5l-1.5 1.5M6.5 13.5 5 15" />
    </>
  ),
};

function NavIcon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name] ?? ICONS.overview}
    </svg>
  );
}

function isActive(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({
  items,
  onNavigate,
}: {
  items: WorkspaceNavItem[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1" aria-label="Workspace">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-neutral-900 text-white shadow-sm"
                : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
            }`}
          >
            <NavIcon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarNav({ items }: { items: WorkspaceNavItem[] }) {
  return (
    <div className="mt-4">
      <NavLinks items={items} />
    </div>
  );
}

export function MobileNav({ items }: { items: WorkspaceNavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        openButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const drawer = drawerRef.current;
      if (!drawer) return;
      const focusable = Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function closeNav() {
    setOpen(false);
    openButtonRef.current?.focus();
  }

  return (
    <div className="md:hidden">
      <button
        ref={openButtonRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
        aria-expanded={open}
        aria-controls="mobile-navigation"
        className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-border-strong bg-surface text-ink-muted hover:bg-surface-subtle"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M3 5h14M3 10h14M3 15h14" />
        </svg>
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={closeNav}
            className="absolute inset-0 bg-neutral-900/40 backdrop-blur-sm"
          />
          <div
            ref={drawerRef}
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Workspace navigation"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface p-4 shadow-overlay"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                DevRel workspace
              </span>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeNav}
                aria-label="Close navigation"
                className="rounded-md p-1 text-ink-muted hover:bg-surface-subtle"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                >
                  <path d="M5 5l10 10M15 5 5 15" />
                </svg>
              </button>
            </div>
            <div className="mt-4 flex-1 overflow-y-auto">
              <NavLinks items={items} onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
