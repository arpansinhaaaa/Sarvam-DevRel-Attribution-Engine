import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Dialog, Tabs, Toast, type TabItem } from "./ui-client";
import { Icon, type IconTone } from "./ui-icons";
import {
  buttonBase,
  buttonGhost,
  buttonOnBrand,
  buttonPrimary,
  buttonSecondary,
  buttonText,
  fieldClass,
  labelClass,
  mutedClass,
  panelClass,
  selectClass,
  selectCompactClass,
  tableCellClass,
  tableClass,
  tableHeadClass,
  tableRowClass,
} from "./ui-styles";

export {
  buttonBase,
  buttonGhost,
  buttonOnBrand,
  buttonPrimary,
  buttonSecondary,
  buttonText,
  fieldClass,
  labelClass,
  mutedClass,
  panelClass,
  selectClass,
  selectCompactClass,
  tableCellClass,
  tableClass,
  tableHeadClass,
  tableRowClass,
};
export { Dialog, Icon, Tabs, Toast };
export type { IconTone, TabItem };

export type BadgeState = "success" | "warning" | "error" | "neutral";

const BADGE_STATES: Record<
  BadgeState,
  { label: string; icon: string; className: string }
> = {
  success: {
    label: "Verified",
    icon: "check",
    className: "text-success bg-success-bg",
  },
  warning: {
    label: "Needs review",
    icon: "clock",
    className: "text-warning bg-warning-bg",
  },
  error: {
    label: "Error",
    icon: "error",
    className: "text-error bg-error-bg",
  },
  neutral: {
    label: "Not connected",
    icon: "off",
    className: "text-muted bg-surface-subtle",
  },
};

export function Badge({
  state,
  children,
}: {
  state: BadgeState;
  children?: ReactNode;
}) {
  const { label, icon, className } = BADGE_STATES[state];
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}
    >
      <Icon name={icon} size={14} tone="inherit" />
      {children ?? label}
    </span>
  );
}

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
        <h1 className="font-heading text-[32px] leading-tight font-semibold tracking-[-0.045em] text-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{actions}</div>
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
  const missing = value === null || value === undefined;
  return (
    <div className={`${panelClass} p-4`}>
      <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
        {label}
      </p>
      <div className="mt-1.5 font-heading text-2xl font-semibold tracking-tight tabular-nums text-ink">
        {missing ? <Badge state="neutral" /> : value}
      </div>
      {hint ? <p className="mt-1 text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export function MetricCard({
  label,
  icon,
  value,
  detail,
  hint,
}: {
  label: string;
  icon: string;
  value: ReactNode | null;
  detail?: ReactNode;
  hint?: string;
}) {
  const missing = value === null || value === undefined;
  return (
    <section
      className={`${panelClass} flex min-w-0 flex-col p-3.5 min-[1400px]:p-4`}
    >
      <div className="grid size-9 shrink-0 place-items-center">
        <Icon name={icon} size={20} tone={missing ? "gray" : undefined} />
      </div>
      <div className="mt-2.5 flex items-start justify-between gap-2">
        <h2 className="font-sans text-sm font-semibold leading-tight text-ink">
          {label}
        </h2>
        {hint ? (
          <span
            role="img"
            aria-label={hint}
            title={hint}
            className="mt-0.5 inline-flex shrink-0 cursor-help text-ink-muted"
          >
            <Icon name="info" size={14} tone="gray" />
          </span>
        ) : null}
      </div>
      <div className="mt-1.5 flex min-h-8 flex-1 items-center">
        {missing ? (
          <Badge state="neutral" />
        ) : (
          <p className="font-heading text-[30px] leading-none font-semibold tracking-[-0.045em] tabular-nums text-ink">
            {value}
          </p>
        )}
      </div>
      {detail ? <p className="mt-1 text-sm text-ink-muted">{detail}</p> : null}
    </section>
  );
}

export function Panel({
  className = "",
  children,
  ...rest
}: ComponentProps<"section">) {
  return (
    <section className={`${panelClass} ${className}`} {...rest}>
      {children}
    </section>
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
    <section className={`${panelClass} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold tracking-[-0.02em] text-ink">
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
    <div className="flex flex-col items-center justify-center rounded-panel border border-dashed border-border bg-page/60 px-6 py-10 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink-muted shadow-card ring-1 ring-border">
        <Icon name="campaigns" size={20} tone="gray" />
      </div>
      <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
      {description ? (
        <p className="mt-1 max-w-md text-sm text-ink-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

const ALERT_TONES: Record<string, string> = {
  info: "border-brand/25 bg-brand-soft text-ink",
  warning: "border-warning/25 bg-warning-bg text-warning",
  success: "border-success/25 bg-success-bg text-success",
  danger: "border-error/25 bg-error-bg text-error",
};

export function Alert({
  tone = "info",
  id,
  children,
}: {
  tone?: "info" | "warning" | "success" | "danger";
  id?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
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
    <div className={`mx-auto max-w-xl ${panelClass} p-8 text-center`}>
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-surface-subtle text-ink-muted">
        <Icon name="company" size={20} tone="gray" />
      </div>
      <h1 className="mt-4 font-heading text-lg font-semibold text-ink">
        {title}
      </h1>
      <p className="mt-2 text-sm text-ink-muted">{description}</p>
      <Link href="/app" className={`mt-5 ${buttonPrimary}`}>
        Go to overview
      </Link>
    </div>
  );
}

const STATUS_STATES: Record<string, BadgeState> = {
  active: "success",
  approved: "success",
  completed: "success",
  verified: "success",
  pending: "warning",
  processing: "warning",
  submitted: "warning",
  under_review: "warning",
  changes_requested: "warning",
  draft: "neutral",
  inactive: "neutral",
  archived: "neutral",
  rejected: "error",
  not_eligible: "error",
  suspended: "error",
  cancelled: "error",
  failed: "error",
};

export function StatusBadge({ status }: { status: string }) {
  const state = STATUS_STATES[status] ?? "neutral";
  return (
    <Badge state={state}>
      <span className="capitalize">{status.replaceAll("_", " ")}</span>
    </Badge>
  );
}

export function ProvenanceBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "green" | "amber" | "blue" | "red";
}) {
  const classes: Record<string, string> = {
    neutral: "border-border bg-surface-subtle text-muted",
    green: "border-success/25 bg-success-bg text-success",
    amber: "border-warning/25 bg-warning-bg text-warning",
    blue: "border-brand/25 bg-brand-soft text-indigo",
    red: "border-error/25 bg-error-bg text-error",
  };
  return (
    <span
      className={`inline-block rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${classes[tone]}`}
    >
      {label}
    </span>
  );
}

export function LoadingState({
  label = "Loading…",
  rows = 2,
  className = "",
}: {
  label?: string;
  rows?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={`space-y-3 ${className}`}
    >
      {Array.from({ length: Math.max(1, rows) }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className={`h-4 rounded bg-surface-subtle ${
            index % 2 === 0 ? "w-2/3" : "w-1/2"
          }`}
        />
      ))}
      <p className="text-sm text-ink-muted">{label}</p>
    </div>
  );
}

export function WaitingState({
  title = "Waiting for first event",
  description,
  action,
  className = "",
}: {
  title?: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-control border border-warning/25 bg-warning-bg p-4 ${className}`}
    >
      <Badge state="warning">{title}</Badge>
      {description ? (
        <p className="mt-2 text-sm text-ink-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  action,
  className = "",
}: {
  title?: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`rounded-control border border-error/25 bg-error-bg p-4 ${className}`}
    >
      <Badge state="error">{title}</Badge>
      {description ? (
        <p className="mt-2 text-sm text-ink-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export const DEFAULT_FUNNEL_STAGES = [
  "Registered",
  "Attended",
  "Verified API activation",
  "Project submitted",
  "Verified project",
] as const;

const FUNNEL_FILLS = [100, 86, 72, 58, 44, 30];

export function Funnel({
  stages = [...DEFAULT_FUNNEL_STAGES],
  values,
  title = "Developer outcome funnel",
  subtitle = "Track how developers progress from registration to verified project outcomes.",
  legend = "Developers",
  className = "",
}: {
  stages?: readonly string[];
  values: (number | null)[];
  title?: string;
  subtitle?: string;
  legend?: string;
  className?: string;
}) {
  const labels = stages.length > 0 ? stages : DEFAULT_FUNNEL_STAGES;
  const count = Math.max(labels.length, values.length);
  const max = Math.max(4, Math.ceil((values[0] ?? 0) / 4) * 4);
  const columns = {
    gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
  };

  return (
    <section
      className={`${panelClass} min-w-0 p-5 sm:p-6 ${className}`}
      aria-label={title}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-semibold tracking-[-0.025em] text-ink">
            {title}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-page px-3 py-1.5 text-xs font-semibold text-ink-muted">
          <span className="size-2 rounded-full bg-chart" />
          {legend}
        </span>
      </div>

      <div className="mt-5 hidden min-[660px]:block" aria-hidden="true">
        <div className="relative ml-9 h-[156px]">
          {[100, 75, 50, 25, 0].map((tick) => (
            <div
              key={tick}
              className="absolute inset-x-0 border-t border-dashed border-line"
              style={{ bottom: `${tick * 0.88}%` }}
            >
              <span className="absolute right-full -translate-y-1/2 pr-2 text-xs text-ink-muted">
                {Math.round((max * tick) / 100)}
              </span>
            </div>
          ))}
          <div className="absolute inset-0 grid" style={columns}>
            {Array.from({ length: count }, (_, index) => {
              const value = values[index] ?? null;
              const fill = FUNNEL_FILLS[index] ?? 30;
              return (
                <div
                  key={labels[index] ?? index}
                  className="relative flex items-end justify-center px-2"
                >
                  {value === null ? (
                    <div className="grid h-6 w-full max-w-[62px] place-items-center">
                      <Icon name="off" size={14} tone="gray" />
                    </div>
                  ) : (
                    <div
                      className="relative w-full max-w-[62px] rounded-t-lg"
                      style={{
                        height: `${Math.min(100, (value / max) * 88)}%`,
                        background: `color-mix(in srgb, var(--accent-2) ${fill}%, var(--ds-surface))`,
                      }}
                    >
                      <span className="absolute inset-x-0 bottom-full mb-1 text-center text-sm font-bold tabular-nums text-ink">
                        {value}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div
          className="ml-9 grid border-t border-line pt-2 text-center"
          style={columns}
        >
          {Array.from({ length: count }, (_, index) => (
            <div
              key={labels[index] ?? index}
              className="px-1 text-sm font-medium leading-snug text-ink-muted"
            >
              {labels[index] ?? `Stage ${index + 1}`}
              {values[index] === null || values[index] === undefined ? (
                <span className="mt-1 block text-xs font-semibold">
                  Not connected
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <ul className="mt-4 space-y-2 min-[660px]:sr-only">
        {Array.from({ length: count }, (_, index) => {
          const value = values[index] ?? null;
          return (
            <li
              key={labels[index] ?? index}
              className="flex items-center justify-between gap-3 border-t border-line pt-2 text-sm"
            >
              <span className="text-ink">
                {labels[index] ?? `Stage ${index + 1}`}
              </span>
              {value === null ? (
                <Badge state="neutral" />
              ) : (
                <span className="font-semibold tabular-nums text-ink">
                  {value}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function BannerArt({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 180"
      className={`pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[43%] sm:block ${className}`}
      fill="none"
      preserveAspectRatio="xMaxYMid slice"
    >
      <ellipse
        cx="224"
        cy="90"
        rx="114"
        ry="55"
        transform="rotate(-25 224 90)"
        stroke="var(--accent-3)"
        strokeWidth="2"
      />
      <g transform="translate(141 41) rotate(-9 69 47)">
        <rect
          width="144"
          height="96"
          rx="17"
          fill="var(--ds-surface)"
          stroke="var(--accent-icon-1)"
          strokeWidth="1.5"
        />
        <path
          d="M21 71h103M21 55h103M21 39h103"
          stroke="var(--accent-2)"
          strokeOpacity=".45"
          strokeDasharray="3 4"
        />
        <path
          d="m24 69 23-15 20 5 25-26 29-12"
          stroke="var(--accent-icon-1)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="121"
          cy="21"
          r="5.5"
          fill="var(--accent-3)"
          stroke="var(--accent-icon-1)"
          strokeWidth="2"
        />
      </g>
      <g transform="translate(113 117) rotate(11 13 13)">
        <Icon name="check" size={26} tone="filled" />
      </g>
      <path
        d="M286 27h18m-9-9v18M276 149h20m-10-10v20"
        stroke="var(--accent-3)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="107" cy="50" r="5" fill="var(--accent-2)" />
      <circle cx="255" cy="154" r="5" fill="var(--accent-3)" />
    </svg>
  );
}

export function CampaignBanner({
  eyebrow = "Current campaign",
  title,
  meta,
  action,
  className = "",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`relative isolate flex min-h-[152px] items-center overflow-hidden rounded-panel bg-brand px-5 py-4 text-on-brand sm:px-6 ${className}`}
    >
      <BannerArt />
      <div className="relative min-w-0 sm:max-w-[55%]">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <Icon name="campaigns" size={16} tone="filled" />
          {eyebrow}
        </p>
        <h2 className="mt-1 font-heading text-2xl font-semibold tracking-[-0.04em] [overflow-wrap:anywhere] sm:text-[28px]">
          {title}
        </h2>
        {meta || action ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
            {action}
            {meta ? <p className="text-sm font-medium">{meta}</p> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function CompanyMark({
  className = "",
  iconSize = 40,
}: {
  className?: string;
  iconSize?: number;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-xl ${className}`}
      style={{ width: iconSize, height: iconSize }}
      aria-hidden="true"
    >
      <Image
        src="/favicon.png"
        alt=""
        width={iconSize}
        height={iconSize}
        className="size-full object-cover"
      />
    </span>
  );
}

export const BUILDTRAIL_PALETTE = {
  accent1: "#3347E8",
  accent2: "#E6437E",
  accent3: "#FFD60A",
} as const;

export function themeColors(): Record<string, string> {
  return {
    "--accent-1": BUILDTRAIL_PALETTE.accent1,
    "--accent-2": BUILDTRAIL_PALETTE.accent2,
    "--accent-3": BUILDTRAIL_PALETTE.accent3,
    "--on-accent": "#FFFFFF",
    "--banner-button-ink": BUILDTRAIL_PALETTE.accent1,
    "--accent-link": BUILDTRAIL_PALETTE.accent1,
    "--accent-icon-1": BUILDTRAIL_PALETTE.accent1,
    "--accent-icon-2": BUILDTRAIL_PALETTE.accent2,
    "--accent-icon-3": "#A16207",
  };
}
