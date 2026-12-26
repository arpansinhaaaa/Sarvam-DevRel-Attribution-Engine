"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { label: "Home", href: "/ambassador" },
  { label: "Events", href: "/ambassador/events" },
];

export default function AmbassadorNav() {
  const pathname = usePathname();
  return (
    <nav
      className="flex items-center gap-1 text-sm"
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
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
