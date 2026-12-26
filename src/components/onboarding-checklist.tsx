"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui-icons";
import { buttonSecondary } from "@/components/ui";
import {
  ONBOARDING_DISMISSED_COOKIE,
  type OnboardingStep,
} from "@/lib/onboarding";

export default function OnboardingChecklist({
  steps,
  completed,
  total,
  dismissed,
  compact = false,
}: {
  steps: OnboardingStep[];
  completed: number;
  total: number;
  dismissed: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const [hidden, setHidden] = useState(dismissed);

  if (hidden) return null;

  function dismiss() {
    document.cookie = `${ONBOARDING_DISMISSED_COOKIE}=1; path=/; max-age=31536000; samesite=lax`;
    setHidden(true);
    router.refresh();
  }

  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <section
      aria-labelledby="onboarding-heading"
      className="rounded-xl border border-border bg-surface p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="onboarding-heading"
            className="text-base font-semibold text-ink"
          >
            Get started with BuildTrail
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {completed} of {total} steps complete. Finish the checklist to get
            the most out of your workspace.
          </p>
        </div>
        <button type="button" onClick={dismiss} className={buttonSecondary}>
          Hide checklist
        </button>
      </div>
      <div
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Onboarding progress"
      >
        <div
          className="h-full rounded-full bg-brand"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ol className={`mt-4 grid gap-2 ${compact ? "" : "sm:grid-cols-2"}`}>
        {steps.map((step) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className={`flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-surface-subtle ${
                step.complete
                  ? "border-border bg-surface"
                  : "border-brand/30 bg-brand-soft"
              }`}
            >
              <span
                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
                  step.complete
                    ? "bg-(--ds-success-bg) text-(--ds-success)"
                    : "border border-border-strong text-ink-muted"
                }`}
              >
                {step.complete ? <Icon name="check" size={14} /> : null}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">
                  {step.title}
                </span>
                <span className="block text-xs text-ink-muted">
                  {step.description}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      {compact ? (
        <div className="mt-3">
          <Link
            href="/app/onboarding"
            className="text-sm font-semibold text-(--accent-1) underline underline-offset-2"
          >
            Open the full onboarding guide
          </Link>
        </div>
      ) : null}
    </section>
  );
}
