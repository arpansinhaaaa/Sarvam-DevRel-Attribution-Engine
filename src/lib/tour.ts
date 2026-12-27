export const TOUR_PENDING_COOKIE = "tour_pending";
export const TOUR_COMPLETED_COOKIE = "tour_completed";
export const TOUR_START_EVENT = "buildtrail:start-tour";

export type TourStep = {
  id: string;
  title: string;
  description: string;
  href: string;
};

/**
 * Guided tour steps for a new workspace. The tour is shown once to new users
 * and can be replayed from Settings at any time.
 */
export const TOUR_STEPS: TourStep[] = [
  {
    id: "overview",
    title: "Overview",
    description:
      "Start here. The overview shows your primary outcomes, activation funnel and recent activity with provenance labels.",
    href: "/app",
  },
  {
    id: "campaigns",
    title: "Campaigns",
    description:
      "Create campaigns and sources so every registration, event and API call can be attributed to the right effort.",
    href: "/app/campaigns",
  },
  {
    id: "integrations",
    title: "Integrations",
    description:
      "Connect a signed webhook, SDK, API usage connector, GitHub or CSV import. Every event keeps its source and verification status.",
    href: "/app/integrations",
  },
  {
    id: "assistant",
    title: "Copilot",
    description:
      "Ask the Copilot for next steps and recommendations based on your workspace data. Every answer shows which model answered.",
    href: "/app/assistant",
  },
  {
    id: "reports",
    title: "Reports",
    description:
      "Review weekly reports and export evidence with provenance labels so you can share results with your team.",
    href: "/app/reports",
  },
];

/** Pure visibility rule so the tour logic can be tested without a browser. */
export function shouldShowTour(input: {
  pending: boolean;
  completed: boolean;
}): boolean {
  return input.pending && !input.completed;
}
