import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export const DEMO_URL =
  "https://drive.google.com/file/d/1LhDiVpeUNh7fU665Cg0vY-aCXtzSjlIV/view?usp=sharing";

export const wrap = "mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12";
export const heroWrap =
  "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[7.5%]";
export const section = "relative py-18";
export const bodyType = "text-[15px] leading-[1.6]";
export const labelType = "text-[13px] leading-[1.6]";
export const cardType =
  "[font-family:var(--ds-font-heading)] text-[18px] leading-[1.4] font-semibold";
export const controlType = "text-[15px]! leading-[1.6]!";

const strokes: Record<string, ReactNode> = {
  overview: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  campaigns: (
    <>
      <path d="m3 11 16-5v12L3 14zM6 15l2 5h3l-2-4M21 10v4" />
    </>
  ),
  developers: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-3-12a4 4 0 0 1 0 8" />
      <circle cx="9" cy="7" r="4" />
    </>
  ),
  integrations: (
    <path d="M9 3v5m6-5v5M7 8h10v3a5 5 0 0 1-10 0V8zm5 8v5M5 8h14" />
  ),
  logo: <path d="M5 17v-4m7 6V9m7 6V5M5 9l7-4 7-2" />,
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  down: <path d="m6 9 6 6 6-6" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  flask: (
    <path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8" />
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8h.01" />
    </>
  ),
  warning: (
    <>
      <path d="M10.3 4.9 2.8 18a1.4 1.4 0 0 0 1.2 2h16a1.4 1.4 0 0 0 1.2-2L13.7 4.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4m0 3h.01" />
    </>
  ),
  bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7z" />,
  repeat: (
    <path d="m17 2 4 4-4 4m4-4H7a4 4 0 0 0-4 4m4 12-4-4 4-4m-4 4h14a4 4 0 0 0 4-4" />
  ),
  shield: (
    <path d="m12 22 3-2c3-2 5-5 5-9V6l-8-3-8 3v5c0 4 2 7 5 9l3 2zm-3-10 2 2 4-4" />
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  off: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h8" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  error: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6m0-6-6 6" />
    </>
  ),
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  back: <path d="M20 12H5m6-6-6 6 6 6" />,
  link: (
    <path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2m2 5a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2" />
  ),
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  qr: (
    <path d="M3 3h6v6H3zm12 0h6v6h-6zM3 15h6v6H3zm12 0h3v3h3v3h-6v-3m6-6h-3m-6-9v6m0 6v6M3 12h6" />
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
    </>
  ),
  account: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="9" r="4" />
      <path d="m11 12 8 8m-3-3 2-2m0 4 2-2" />
    </>
  ),
  activity: <path d="M2 12h5l3-7 4 14 3-7h5" />,
  analytics: <path d="M4 4v16h16M8 15l4-5 3 2 5-6" />,
  reports: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 8h6m-6 4h6m-6 4h4" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
      <circle cx="8" cy="7" r="2" fill="currentColor" />
      <circle cx="15" cy="12" r="2" fill="currentColor" />
      <circle cx="10" cy="17" r="2" fill="currentColor" />
    </>
  ),
  company: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="m4 15 5-5 4 4 3-3 4 4M14 8h.01" />
    </>
  ),
  layers: <path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5" />,
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />,
  mic: (
    <>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6" />
    </>
  ),
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  chat: (
    <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.7-3.1A7.5 7.5 0 1 1 20 11.5ZM9 12h7m-7-3h5" />
  ),
  upload: <path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" />,
  play: <path d="M8 5v14l11-7z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
};

const iconTones = {
  brand: "text-(--accent-1)",
  chart: "text-(--accent-2)",
  highlight: "text-(--ds-gold)",
  filled: "text-brand-contrast",
  green: "text-(--ds-success)",
  amber: "text-(--ds-warning)",
  red: "text-(--ds-error)",
  gray: "text-ink-muted",
  inherit: "",
} as const;

export type IconTone = keyof typeof iconTones;

const iconAccents: Record<string, IconTone> = {
  campaigns: "chart",
  activity: "chart",
  analytics: "chart",
  bolt: "chart",
  integrations: "highlight",
  reports: "highlight",
  repeat: "highlight",
};

export function Icon({
  name,
  size = 18,
  tone = iconAccents[name] ?? "brand",
}: {
  name: string;
  size?: number;
  tone?: IconTone;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${iconTones[tone]}`}
    >
      {strokes[name]}
    </svg>
  );
}

export const panel =
  "rounded-[20px] border border-border bg-surface shadow-[0_4px_18px_#28356809]";

export const floatingCard = `${panel} absolute border-[color-mix(in_srgb,var(--ds-surface)_70%,transparent)] bg-[color-mix(in_srgb,var(--ds-surface)_85%,transparent)] p-4 backdrop-blur-md sm:p-5`;

const focus =
  "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export const primary = `${focus} inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-contrast hover:brightness-95`;

export const secondary = `${focus} inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3.5 text-sm font-semibold text-ink hover:bg-surface-muted`;

export const textButton = `${focus} inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-semibold text-(--accent-1) hover:underline`;

export const navLink = `${focus} inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-semibold text-ink-muted hover:text-(--accent-1) hover:underline`;

export const field =
  "block min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:bg-(--ds-neutral-bg) disabled:text-ink-muted";

export const label = "block text-sm font-semibold text-ink";

export const muted = "text-sm leading-relaxed text-ink-muted";

export const brandSoft =
  "bg-[color-mix(in_srgb,var(--accent-1)_10%,white)] text-(--accent-1)";

export const chartSoft =
  "bg-[color-mix(in_srgb,var(--accent-2)_18%,white)] text-ink";

export const highlightSoft =
  "bg-[color-mix(in_srgb,var(--accent-3)_30%,white)] text-(--ds-gold)";

export const successSoft =
  "bg-(--ds-success-bg) text-(--ds-success)";

export const neutralSoft = "bg-surface-muted text-ink-muted";

const brandLink = `${focus} inline-flex min-h-11 items-center gap-2 rounded-xl [font-family:var(--ds-font-heading)] text-[18px] leading-[1.4] font-semibold hover:underline`;

export function Brand({
  to = "/",
  light = false,
}: {
  to?: string;
  light?: boolean;
}) {
  return (
    <Link
      href={to}
      className={`${brandLink} ${light ? "text-(--ds-surface)" : "text-ink"}`}
    >
      <Image
        src="/favicon.png"
        alt=""
        width={32}
        height={32}
        className="size-8 rounded-lg"
      />
      BuildTrail
    </Link>
  );
}

export function Heading({
  id,
  title,
  subtitle,
}: {
  id: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div>
      <h2
        id={id}
        className="max-w-3xl text-[32px] leading-[1.2] font-semibold tracking-tight"
      >
        {title}
      </h2>
      {subtitle ? (
        <p className="mt-2 max-w-2xl text-ink-muted">{subtitle}</p>
      ) : null}
    </div>
  );
}

export function HomeActions({
  className = "",
  tone = "default",
}: {
  className?: string;
  tone?: "default" | "light";
}) {
  const primaryClass =
    tone === "light"
      ? `${focus} inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-(--ds-surface) px-4 text-[15px] leading-[1.6] font-semibold text-ink hover:underline`
      : `${primary} text-[15px]! leading-[1.6]!`;
  const secondaryClass =
    tone === "light"
      ? `${focus} inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--ds-surface)_50%,transparent)] px-3.5 text-[15px] leading-[1.6] font-semibold text-(--ds-surface) hover:bg-[color-mix(in_srgb,var(--ds-surface)_10%,transparent)]`
      : `${secondary} text-[15px]! leading-[1.6]!`;
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <Link href="/signup" className={primaryClass}>
        Create workspace <Icon name="arrow" size={20} tone="filled" />
      </Link>
      <a
        href={DEMO_URL}
        target="_blank"
        rel="noreferrer"
        className={secondaryClass}
      >
        <Icon
          name="play"
          size={16}
          tone={tone === "light" ? "inherit" : "brand"}
        />
        Watch demo
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}

export function TrailMark({ light = false }: { light?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 110 22"
      className={`pointer-events-none absolute -top-2.5 left-1/2 z-10 h-5 w-26 -translate-x-1/2 ${
        light ? "text-(--ds-surface)" : "text-(--accent-1)"
      }`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path
        d="M7 11c18-12 31-12 48 0s31 12 48 0"
        strokeDasharray="1 6"
      />
      <circle cx="5" cy="11" r="2" fill="currentColor" />
      <circle cx="105" cy="11" r="2" fill="currentColor" />
    </svg>
  );
}

export function Pill({
  children,
  tone = "brand",
  className = "",
}: {
  children: ReactNode;
  tone?: "brand" | "neutral" | "outline" | "outline-light";
  className?: string;
}) {
  const tones: Record<string, string> = {
    brand: brandSoft,
    neutral: neutralSoft,
    outline:
      "border border-[color-mix(in_srgb,var(--ds-text)_35%,transparent)] text-ink",
    "outline-light":
      "border border-[color-mix(in_srgb,var(--ds-surface)_50%,transparent)] text-(--ds-surface)",
  };
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-[13px] leading-[1.6] font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
