"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { reportClientError } from "@/lib/client-error";

/**
 * Error boundary for the /ambassador workspace. It renders inside the
 * ambassador shell, so the header and sign-out stay available.
 */
export default function AmbassadorError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError(error, "error-boundary");
  }, [error]);

  return (
    <div className="rounded-[20px] border border-border bg-surface p-6 shadow-[0_4px_18px_#28356809] sm:p-8">
      <p className="text-xs font-semibold tracking-wider text-error uppercase">
        Ambassador workspace
      </p>
      <h1 className="mt-2 [font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
        This page could not load
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        Something went wrong while loading your ambassador workspace. Try
        again, or go back to the ambassador home.
      </p>
      {error.digest ? (
        <p className="mt-3 text-xs text-ink-muted">
          Reference: {error.digest}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonPrimary}>
          Try again
        </button>
        <Link href="/ambassador" className={buttonSecondary}>
          Go to ambassador home
        </Link>
      </div>
    </div>
  );
}
