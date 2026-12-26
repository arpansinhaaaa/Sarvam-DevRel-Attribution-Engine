"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { reportClientError } from "@/lib/client-error";

/**
 * Error boundary for the /app workspace. It renders inside the workspace
 * shell, so navigation and the signed-in header stay available.
 */
export default function AppError({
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
    <div className="max-w-xl">
      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <p className="text-xs font-semibold tracking-wider text-error uppercase">
          Workspace error
        </p>
        <h1 className="mt-2 [font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
          This page could not load
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Something went wrong while loading this workspace page. Try again,
          or go back to the overview.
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
          <Link href="/app" className={buttonSecondary}>
            Go to overview
          </Link>
        </div>
      </div>
    </div>
  );
}
