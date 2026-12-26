"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  PublicCard,
  PublicShell,
  PublicStatusIcon,
} from "@/components/public-shell";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { reportClientError } from "@/lib/client-error";

export default function ErrorPage({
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
    <PublicShell footer="BuildTrail · Evidence-backed developer programme analytics">
      <PublicCard>
        <PublicStatusIcon tone="danger">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5M12 16h.01" />
          </svg>
        </PublicStatusIcon>
        <h1 className="mt-4 [font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          An unexpected error occurred while loading this page. You can try
          again or return to the workspace.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className={buttonPrimary}>
            Try again
          </button>
          <Link href="/app" className={buttonSecondary}>
            Go to workspace
          </Link>
        </div>
      </PublicCard>
    </PublicShell>
  );
}
