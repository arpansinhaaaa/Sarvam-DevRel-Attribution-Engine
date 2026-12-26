"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  UI_LANGUAGE_COOKIE,
  UI_LOCALES,
  type UiLocale,
} from "@/lib/i18n/dictionary";

/**
 * Stores the workspace UI language in a cookie and refreshes the server
 * layout so the navigation labels update. Page content and AI answers are
 * translated on demand with Mayura or Sarvam Translate.
 */
export default function LanguageSwitcher({
  current,
  labels,
}: {
  current: UiLocale;
  labels?: { language?: string };
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const label = labels?.language ?? "Language";

  function change(locale: string) {
    setPending(true);
    document.cookie = `${UI_LANGUAGE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
    setPending(false);
  }

  return (
    <label className="flex items-center justify-between gap-2 px-2 text-xs text-ink-muted">
      <span>{label}</span>
      <select
        value={current}
        onChange={(event) => change(event.target.value)}
        disabled={pending}
        aria-label={label}
        className="min-h-11 rounded-control border border-border bg-surface px-2 text-xs text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
      >
        {UI_LOCALES.map((locale) => (
          <option key={locale.code} value={locale.code}>
            {locale.nativeLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
