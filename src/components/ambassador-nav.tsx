"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { key: "home", label: "Home", href: "/ambassador" },
  { key: "events", label: "Events", href: "/ambassador/events" },
  { key: "profile", label: "Profile", href: "/ambassador/profile" },
] as const;

export default function AmbassadorNav({
  labels,
}: {
  labels?: { home?: string; events?: string; profile?: string };
}) {
  const pathname = usePathname();
  return (
    <nav
      className="flex flex-wrap items-center gap-1 text-sm"
      aria-label="Ambassador workspace"
    >
      {ITEMS.map((item) => {
        const active =
          item.href === "/ambassador"
            ? pathname === "/ambassador"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-xl px-3 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              active
                ? "bg-brand text-brand-contrast"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink"
            }`}
          >
            {labels?.[item.key] ?? item.label}
          </Link>
        );
      })}
    </nav>
  );
}
