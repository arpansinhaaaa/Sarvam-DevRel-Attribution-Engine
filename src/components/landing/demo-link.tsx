"use client";

import { useEffect, useState } from "react";

export const DEMO_EMBED_URL =
  "https://drive.google.com/file/d/1LhDiVpeUNh7fU665Cg0vY-aCXtzSjlIV/preview";

function PlayIcon({ tone }: { tone: "default" | "light" }) {
  return (
    <svg
      aria-hidden="true"
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${tone === "light" ? "" : "text-(--accent-1)"}`}
    >
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

/**
 * Opens the BuildTrail demo in an in-page modal so visitors stay on the
 * site. The Google Drive preview player is embedded in an iframe; there is
 * no outbound Drive link.
 */
export function DemoLink({
  className = "",
  tone = "default",
  onClick,
  label = "Watch demo",
}: {
  className?: string;
  tone?: "default" | "light";
  onClick?: () => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          onClick?.();
          setOpen(true);
        }}
        className={`inline-flex items-center gap-2 whitespace-nowrap ${className}`}
      >
        <PlayIcon tone={tone} />
        {label}
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="BuildTrail demo"
            className="w-full max-w-3xl rounded-xl border border-border bg-surface p-3 shadow-card"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">BuildTrail demo</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-ink hover:bg-surface-subtle"
              >
                Close
              </button>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
              <iframe
                src={DEMO_EMBED_URL}
                title="BuildTrail demo"
                allow="autoplay; fullscreen"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
            <p className="mt-2 text-xs text-ink-muted">
              If the video does not play here, refresh the page and try again.
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
