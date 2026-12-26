"use client";

import { useEffect } from "react";

const STORAGE_PREFIX = "devrel:scroll:";

function keyFor(pathname: string, search: string): string {
  return `${STORAGE_PREFIX}${pathname}${search}`;
}

function restoreScroll(key: string): void {
  let saved: string | null = null;
  try {
    saved = window.sessionStorage.getItem(key);
  } catch {
    return;
  }
  if (!saved) return;
  const y = Number(saved);
  if (!Number.isFinite(y) || y <= 0) return;
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  // Restore instantly even when smooth scrolling is enabled globally.
  root.style.scrollBehavior = "auto";
  window.scrollTo(0, y);
  root.style.scrollBehavior = previous;
}

/**
 * Saves the scroll position for each visited URL and restores it when the
 * user navigates back or forward. New navigations keep the browser default
 * of starting at the top.
 */
export default function ScrollRestoration() {
  useEffect(() => {
    let frame = 0;

    const save = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        try {
          window.sessionStorage.setItem(
            keyFor(window.location.pathname, window.location.search),
            String(window.scrollY),
          );
        } catch {
          // Storage can be unavailable in private mode; ignore.
        }
      });
    };

    const onPopState = () => {
      const key = keyFor(window.location.pathname, window.location.search);
      window.requestAnimationFrame(() => restoreScroll(key));
    };

    window.addEventListener("scroll", save, { passive: true });
    window.addEventListener("popstate", onPopState);

    const navigation = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (navigation?.type === "back_forward") {
      const key = keyFor(window.location.pathname, window.location.search);
      window.requestAnimationFrame(() => restoreScroll(key));
    }

    return () => {
      window.removeEventListener("scroll", save);
      window.removeEventListener("popstate", onPopState);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
