import Link from "next/link";
import type { ReactNode } from "react";

export const buttonBase =
  "inline-flex items-center justify-center gap-1.5 rounded-control px-3 py-1.5 text-sm font-medium transition-[background-color,border-color,color,transform,opacity] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";

export const buttonPrimary = `${buttonBase} bg-brand text-brand-contrast hover:bg-brand-hover`;

export const buttonSecondary = `${buttonBase} border border-border-strong bg-surface text-ink hover:bg-surface-subtle`;

export const buttonGhost = `${buttonBase} text-ink-muted hover:bg-surface-subtle`;

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-ink-muted">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
        {label}
      </p>
      <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-ink">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export function SectionCard({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-card border border-border bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-ink">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-border-strong bg-surface-muted/60 px-6 py-10 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-neutral-400 shadow-card ring-1 ring-border">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 11.5 5.2 5h9.6L17 11.5V15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
          <path d="M3 11.5h4l1 2h4l1-2h4" />
        </svg>
      </div>
      <p className="mt-3 text-sm font-medium text-ink">{title}</p>
      {description ? (
        <p className="mt-1 max-w-md text-sm text-ink-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

const ALERT_TONES: Record<string, string> = {
  info: "border-blue-200 bg-blue-50 text-blue-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  success: "border-green-200 bg-green-50 text-green-900",
  danger: "border-red-200 bg-red-50 text-red-800",
};

export function Alert({
  tone = "info",
  children,
}: {
  tone?: "info" | "warning" | "success" | "danger";
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : undefined}
      className={`rounded-control border px-3 py-2 text-sm ${ALERT_TONES[tone]}`}
    >
      {children}
    </div>
  );
}

export function NoOrganisationState({
  title,
  description = "Create your organisation on the overview page first.",
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mx-auto max-w-xl rounded-card border border-border bg-surface p-8 text-center shadow-card">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-surface-subtle text-ink-muted">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 17V6l7-3 7 3v11" />
          <path d="M7 17v-5h6v5M7 8h.01M10 8h.01M13 8h.01" />
        </svg>
      </div>
      <h1 className="mt-4 text-lg font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-sm text-ink-muted">{description}</p>
      <Link href="/app" className={`mt-5 ${buttonPrimary}`}>
        Go to overview
      </Link>
    </div>
  );
}

const STATUS_TONES: Record<string, string> = {
  active: "border-green-200 bg-green-50 text-green-700",
  approved: "border-green-200 bg-green-50 text-green-700",
  completed: "border-green-200 bg-green-50 text-green-700",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  submitted: "border-amber-200 bg-amber-50 text-amber-700",
  under_review: "border-blue-200 bg-blue-50 text-blue-700",
  changes_requested: "border-amber-200 bg-amber-50 text-amber-700",
  draft: "border-neutral-200 bg-neutral-100 text-neutral-600",
  inactive: "border-neutral-200 bg-neutral-100 text-neutral-600",
  archived: "border-neutral-200 bg-neutral-100 text-neutral-600",
  rejected: "border-red-200 bg-red-50 text-red-700",
  not_eligible: "border-red-200 bg-red-50 text-red-700",
  suspended: "border-red-200 bg-red-50 text-red-700",
  cancelled: "border-red-200 bg-red-50 text-red-700",
};

export function StatusBadge({ status }: { status: string }) {
  const tone =
    STATUS_TONES[status] ?? "border-neutral-200 bg-neutral-100 text-neutral-600";
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${tone}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

export function ProvenanceBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "green" | "amber" | "blue";
}) {
  const classes: Record<string, string> = {
    neutral: "border-neutral-200 bg-neutral-50 text-neutral-600",
    green: "border-green-200 bg-green-50 text-green-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    blue: "border-blue-200 bg-blue-50 text-blue-700",
  };
  return (
    <span
      className={`inline-block rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${classes[tone]}`}
    >
      {label}
    </span>
  );
}
