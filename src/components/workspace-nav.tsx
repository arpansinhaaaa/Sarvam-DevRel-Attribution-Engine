"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./ui-icons";
import { buttonSecondary, fieldClass, panelClass } from "./ui-styles";
import type { UiStrings } from "@/lib/i18n/dictionary";

export type WorkspaceNavItem = {
  label: string;
  href: string;
  icon: string;
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({
  items,
  label,
  onNavigate,
}: {
  items: WorkspaceNavItem[];
  label: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1" aria-label={label}>
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center gap-2.5 rounded-control px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
              active
                ? "bg-brand text-on-brand shadow-[0_5px_12px_color-mix(in_srgb,var(--accent-1)_24%,transparent)]"
                : "text-ink hover:bg-brand-soft"
            }`}
          >
            <Icon name={item.icon} size={20} tone={active ? "filled" : undefined} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function WorkspaceSearch({
  items,
  labels,
}: {
  items: WorkspaceNavItem[];
  labels: UiStrings;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      inputRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  function close() {
    setOpen(false);
    setQuery("");
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    triggerRef.current?.focus();
  }

  const normalized = query.trim().toLowerCase();
  const matches = normalized
    ? items.filter(
        (item) =>
          item.label.toLowerCase().includes(normalized) ||
          item.href.toLowerCase().includes(normalized),
      )
    : items;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setQuery("");
          setOpen(true);
        }}
        className={`${buttonSecondary} w-full justify-start`}
      >
        <Icon name="search" size={20} />
        {labels.searchWorkspace}
      </button>
      <dialog
        ref={dialogRef}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClose={() => {
          setOpen(false);
          setQuery("");
          triggerRef.current?.focus();
        }}
        aria-labelledby={titleId}
        className={`${panelClass} fixed inset-0 m-auto max-h-[min(90vh,640px)] w-[min(92vw,520px)] overflow-y-auto p-6 text-ink shadow-overlay backdrop:bg-ink/35`}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-heading text-xl font-semibold">
            {labels.searchWorkspace}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label={labels.closeNavigation}
            className={buttonSecondary}
          >
            <Icon name="error" />
          </button>
        </div>
        <label className="block">
          <span className="sr-only">{labels.searchWorkspace}</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.searchWorkspace}
            className={fieldClass}
          />
        </label>
        {matches.length > 0 ? (
          <ul className="mt-4 space-y-1">
            {matches.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={close}
                  className="flex min-h-11 items-center gap-2.5 rounded-control px-3 text-sm font-medium text-ink hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <Icon name={item.icon} size={20} />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-ink-muted">{labels.noMatches}</p>
        )}
      </dialog>
    </>
  );
}

export function SidebarNav({
  items,
  labels,
}: {
  items: WorkspaceNavItem[];
  labels: UiStrings;
}) {
  return (
    <div className="mt-4">
      <WorkspaceSearch items={items} labels={labels} />
      <p className="mb-2 mt-5 flex items-center gap-2 px-3 text-sm font-semibold text-muted">
        <span
          aria-hidden="true"
          className="h-1 w-6 rounded-full bg-linear-to-r from-chart to-highlight"
        />
        {labels.workspace}
      </p>
      <NavLinks items={items} label={labels.workspace} />
    </div>
  );
}

export function MobileNav({
  items,
  labels,
}: {
  items: WorkspaceNavItem[];
  labels: UiStrings;
}) {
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
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    function onViewportChange(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }
    desktopQuery.addEventListener("change", onViewportChange);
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
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      desktopQuery.removeEventListener("change", onViewportChange);
      document.body.style.overflow = previousOverflow;
    };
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
        aria-label={labels.openNavigation}
        aria-expanded={open}
        aria-controls="mobile-navigation"
        className="inline-flex size-11 items-center justify-center rounded-control border border-border-strong bg-surface text-ink-muted hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <Icon name="menu" size={20} />
      </button>

      {open
        ? createPortal(
            <div className="fixed inset-0 z-50 md:hidden">
              <button
                type="button"
                aria-label={labels.closeNavigation}
                onClick={closeNav}
                className="absolute inset-0 touch-none bg-ink/35 backdrop-blur-sm"
              />
              <div
                ref={drawerRef}
                id="mobile-navigation"
                role="dialog"
                aria-modal="true"
                aria-label={labels.workspace}
                className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface p-4 shadow-overlay"
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading text-sm font-semibold text-ink">
                    BuildTrail
                  </span>
                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={closeNav}
                    aria-label={labels.closeNavigation}
                    className="inline-flex size-11 items-center justify-center rounded-control text-ink-muted hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <Icon name="close" size={20} />
                  </button>
                </div>
                <div className="mt-4 flex-1 touch-pan-y overflow-y-auto overscroll-contain">
                  <NavLinks
                    items={items}
                    label={labels.workspace}
                    onNavigate={() => setOpen(false)}
                  />
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
