/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ReactNode } from "react";

export function BrandLink({
  href = "/",
  subtitle,
  light = false,
}: {
  href?: string;
  subtitle?: string;
  light?: boolean;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <img
        src="/favicon.png"
        alt=""
        width={32}
        height={32}
        className="size-8 shrink-0 rounded-lg"
      />
      <span className="min-w-0">
        <span
          className={`block [font-family:var(--ds-font-heading)] text-[18px] leading-[1.2] font-semibold ${
            light ? "text-(--ds-surface)" : "text-ink"
          }`}
        >
          BuildTrail
        </span>
        {subtitle ? (
          <span
            className={`block text-[11px] font-medium tracking-wider uppercase ${
              light
                ? "text-[color-mix(in_srgb,var(--ds-surface)_70%,transparent)]"
                : "text-ink-muted"
            }`}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  );
}

export function PublicHeader({ actions }: { actions?: ReactNode }) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <BrandLink />
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}

export function PublicShell({
  children,
  actions,
  footer,
}: {
  children: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-muted">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ink focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-surface"
      >
        Skip to content
      </a>
      <PublicHeader actions={actions} />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6"
      >
        <div className="w-full max-w-md">{children}</div>
      </main>
      <footer className="px-6 py-6 text-center text-xs text-ink-muted">
        {footer === undefined
          ? "BuildTrail · Evidence-backed developer programme analytics · Built with Sarvam AI"
          : footer}
      </footer>
    </div>
  );
}

export function PublicCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[20px] border border-border bg-surface p-6 shadow-[0_4px_18px_#28356809] sm:p-8 ${className}`}
    >
      {children}
    </div>
  );
}

const STATUS_TONES = {
  success: "bg-(--ds-success-bg) text-(--ds-success)",
  warning: "bg-(--ds-warning-bg) text-(--ds-warning)",
  danger: "bg-(--ds-error-bg) text-(--ds-error)",
  neutral: "bg-(--ds-neutral-bg) text-(--ds-neutral)",
} as const;

export function PublicStatusIcon({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof STATUS_TONES;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex h-10 w-10 items-center justify-center rounded-full ${STATUS_TONES[tone]}`}
    >
      {children}
    </div>
  );
}
