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
            className={`rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
              active
                ? "bg-neutral-900 text-white"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
