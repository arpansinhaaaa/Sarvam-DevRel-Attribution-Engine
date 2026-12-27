"use client";

import { buttonSecondary } from "@/components/ui";
import { TOUR_START_EVENT } from "@/lib/tour";

/** Replays the workspace tour from Settings. */
export default function StartTourButton() {
  return (
    <button
      type="button"
      onClick={() => {
        window.dispatchEvent(new CustomEvent(TOUR_START_EVENT));
      }}
      className={buttonSecondary}
    >
      Take the tour
    </button>
  );
}
