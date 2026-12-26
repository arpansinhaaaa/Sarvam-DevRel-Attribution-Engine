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
}: {
  current: UiLocale;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  function change(locale: string) {
    setPending(true);
    document.cookie = `${UI_LANGUAGE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
    setPending(false);
  }

  return (
    <label className="flex items-center justify-between gap-2 px-2 text-xs text-neutral-500">
      <span>Language</span>
      <select
        value={current}
        onChange={(event) => change(event.target.value)}
        disabled={pending}
        aria-label="Workspace language"
        className="rounded-md border border-neutral-200 bg-white px-1.5 py-1 text-xs text-neutral-700"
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
