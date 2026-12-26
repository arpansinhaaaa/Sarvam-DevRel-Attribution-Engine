import type { ReactNode } from "react";

const strokes: Record<string, ReactNode> = {
  overview: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  campaigns: <path d="m3 11 16-5v12L3 14zM6 15l2 5h3l-2-4M21 10v4" />,
  developers: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-3-12a4 4 0 0 1 0 8" />
      <circle cx="9" cy="7" r="4" />
    </>
  ),
  integrations: <path d="M9 3v5m6-5v5M7 8h10v3a5 5 0 0 1-10 0V8zm5 8v5M5 8h14" />,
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
  flask: <path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8" />,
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
  repeat: <path d="m17 2 4 4-4 4m4-4H7a4 4 0 0 0-4 4m4 12-4-4 4-4m-4 4h14a4 4 0 0 0 4-4" />,
  shield: <path d="m12 22 3-2c3-2 5-5 5-9V6l-8-3-8 3v5c0 4 2 7 5 9l3 2zm-3-10 2 2 4-4" />,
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
  link: <path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2m2 5a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  qr: <path d="M3 3h6v6H3zm12 0h6v6h-6zM3 15h6v6H3zm12 0h3v3h3v3h-6v-3m6-6h-3m-6-9v6m0 6v6M3 12h6" />,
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
      <circle cx="8" cy="7" r="2" fill="var(--ds-surface)" />
      <circle cx="15" cy="12" r="2" fill="var(--ds-surface)" />
      <circle cx="10" cy="17" r="2" fill="var(--ds-surface)" />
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
  chat: <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.7-3.1A7.5 7.5 0 1 1 20 11.5ZM9 12h7m-7-3h5" />,
  upload: <path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  send: <path d="M4 12 20 4l-6 16-3-7z" />,
  logout: <path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5m5-4 4-4-4-4m4 4H9" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v2a3 3 0 0 0 3 3m8-5h3v2a3 3 0 0 1-3 3m-4 3v4m-3 0h6" />,
  map: <path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14m6-12v14" />,
  sparkles: <path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" />,
  file: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="m13 7 4 4" />
    </>
  ),
  trash: <path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" />,
  refresh: <path d="M20 11a8 8 0 0 0-14-5L4 8m0-4v4h4m-4 5a8 8 0 0 0 14 5l2-2m0 4v-4h-4" />,
  external: <path d="M14 4h6v6m0-6-9 9M10 6H5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5" />,
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  play: <path d="M7 4v16l13-8z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  volume: <path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12" />,
  ambassadors: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <circle cx="7" cy="7" r="2.5" />
      <path d="M2.5 16a4.5 4.5 0 0 1 9 0" />
      <circle cx="14" cy="8" r="2" />
      <path d="M12.5 16a3.5 3.5 0 0 1 5 0" />
    </g>
  ),
  journeys: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <circle cx="5" cy="5" r="1.5" />
      <circle cx="15" cy="15" r="1.5" />
      <path d="M6.5 5H11a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h4.5" />
    </g>
  ),
  graph: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <circle cx="5" cy="5" r="2" />
      <circle cx="15" cy="5" r="2" />
      <circle cx="10" cy="15" r="2" />
      <path d="M6.5 6.5 9 13M13.5 6.5 11 13M7 5h6" />
    </g>
  ),
  events: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <rect x="3" y="5" width="14" height="12" rx="2" />
      <path d="M3 9h14M7 3v4M13 3v4" />
    </g>
  ),
  projects: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <path d="M3 6a1 1 0 0 1 1-1h4l1.5 2H16a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
    </g>
  ),
  leaderboards: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <path d="M4 16V9M10 16V4M16 16v-5" />
    </g>
  ),
  geography: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <path d="M10 17s5-4.5 5-9a5 5 0 0 0-10 0c0 4.5 5 9 5 9z" />
      <circle cx="10" cy="8" r="1.8" />
    </g>
  ),
  insights: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <path d="M10 3l1.8 4.2L16 9l-4.2 1.8L10 15l-1.8-4.2L4 9l4.2-1.8z" />
    </g>
  ),
  assistant: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <path d="M4 5h12a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H9l-3 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />
      <path d="M7 9h6M7 11.5h3" />
    </g>
  ),
  translate: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <circle cx="10" cy="10" r="6.5" />
      <path d="M3.5 10h13M10 3.5c2 2 2 11 0 13M10 3.5c-2 2-2 11 0 13" />
    </g>
  ),
  documents: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <path d="M6 3h5l3 3v11H6z" />
      <path d="M11 3v3h3M8.5 10h3M8.5 13h3" />
    </g>
  ),
  voice: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <rect x="8" y="3" width="4" height="8" rx="2" />
      <path d="M5.5 9.5a4.5 4.5 0 0 0 9 0M10 14v3M7.5 17h5" />
    </g>
  ),
  studio: (
    <g transform="scale(1.2)" strokeWidth={1.375}>
      <path d="M4 16l1-4 8-8 3 3-8 8z" />
      <path d="M12 5l3 3" />
    </g>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </>
  ),
};

export type IconTone =
  | "brand"
  | "chart"
  | "highlight"
  | "filled"
  | "green"
  | "amber"
  | "red"
  | "gray"
  | "inherit";

const iconTones: Record<IconTone, string> = {
  brand: "text-brand-icon",
  chart: "text-chart-icon",
  highlight: "text-highlight-icon",
  filled: "text-on-brand",
  green: "text-success",
  amber: "text-warning",
  red: "text-error",
  gray: "text-muted",
  inherit: "",
};

const iconAccents: Record<string, IconTone> = {
  campaigns: "chart",
  activity: "chart",
  analytics: "chart",
  bolt: "chart",
  integrations: "highlight",
  reports: "highlight",
  repeat: "highlight",
  events: "chart",
  journeys: "chart",
  leaderboards: "chart",
  studio: "chart",
  voice: "chart",
  assistant: "chart",
  insights: "highlight",
  geography: "highlight",
  translate: "highlight",
  documents: "highlight",
};

export function Icon({
  name,
  size = 18,
  tone = iconAccents[name] ?? "brand",
  className = "",
}: {
  name: string;
  size?: number;
  tone?: IconTone;
  className?: string;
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
      className={`shrink-0 ${iconTones[tone]} ${className}`}
    >
      {strokes[name] ?? strokes.overview}
    </svg>
  );
}
