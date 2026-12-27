"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  buttonGhost,
  buttonPrimary,
  buttonSecondary,
} from "@/components/ui";
import {
  TOUR_COMPLETED_COOKIE,
  TOUR_PENDING_COOKIE,
  TOUR_START_EVENT,
  TOUR_STEPS,
} from "@/lib/tour";

function setCookie(name: string, value: string, maxAgeSeconds: number): void {
  document.cookie = `${name}=${value}; path=/; max-age=${maxAgeSeconds}; samesite=lax`;
}

/**
 * New-user guided tour. It opens once when the workspace is created, and can
 * be replayed from Settings through the TOUR_START_EVENT window event.
 */
export default function ProductTour({
  initialOpen,
}: {
  initialOpen: boolean;
}) {
  const [open, setOpen] = useState(initialOpen);
  const [stepIndex, setStepIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setCookie(TOUR_COMPLETED_COOKIE, "1", 60 * 60 * 24 * 365);
    setCookie(TOUR_PENDING_COOKIE, "", 0);
    setOpen(false);
    setStepIndex(0);
    previousFocusRef.current?.focus();
  }, []);

  const start = useCallback(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setStepIndex(0);
    setOpen(true);
  }, []);

  useEffect(() => {
    function handleStart() {
      start();
    }
    window.addEventListener(TOUR_START_EVENT, handleStart);
    return () => window.removeEventListener(TOUR_START_EVENT, handleStart);
  }, [start]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialogRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setStepIndex((current) =>
          Math.min(current + 1, TOUR_STEPS.length - 1),
        );
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setStepIndex((current) => Math.max(current - 1, 0));
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, close]);

  if (!open) return null;

  const step = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-tour-title"
        aria-describedby="product-tour-description"
        tabIndex={-1}
        className="w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
            Workspace tour
          </p>
          <p className="text-xs font-medium text-ink-muted">
            Step {stepIndex + 1} of {TOUR_STEPS.length}
          </p>
        </div>

        <h2
          id="product-tour-title"
          className="mt-3 font-heading text-xl font-semibold tracking-tight text-ink"
        >
          {step.title}
        </h2>
        <p
          id="product-tour-description"
          className="mt-2 text-sm leading-relaxed text-ink-muted"
        >
          {step.description}
        </p>

        <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
          {TOUR_STEPS.map((tourStep, index) => (
            <span
              key={tourStep.id}
              className={`h-1.5 flex-1 rounded-full ${
                index === stepIndex ? "bg-brand" : "bg-surface-subtle"
              }`}
            />
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={close} className={buttonGhost}>
            Skip tour
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={step.href}
              onClick={close}
              className={buttonSecondary}
            >
              Open {step.title}
            </Link>
            {!isFirst ? (
              <button
                type="button"
                onClick={() => setStepIndex((current) => current - 1)}
                className={buttonSecondary}
              >
                Back
              </button>
            ) : null}
            {isLast ? (
              <button type="button" onClick={close} className={buttonPrimary}>
                Finish
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setStepIndex((current) =>
                    Math.min(current + 1, TOUR_STEPS.length - 1),
                  )
                }
                className={buttonPrimary}
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
