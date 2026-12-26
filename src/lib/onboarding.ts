export const ONBOARDING_DISMISSED_COOKIE = "onboarding_dismissed";

export type OnboardingStepKey =
  | "workspace"
  | "integration"
  | "campaign"
  | "event"
  | "ambassador"
  | "team";

export type OnboardingStep = {
  key: OnboardingStepKey;
  title: string;
  description: string;
  href: string;
  complete: boolean;
};

export type OnboardingCounts = {
  integrations: number;
  campaigns: number;
  events: number;
  ambassadors: number;
  members: number;
};

/** Pure step builder so the checklist logic can be tested without a database. */
export function buildOnboardingSteps(
  counts: OnboardingCounts,
): OnboardingStep[] {
  return [
    {
      key: "workspace",
      title: "Create your workspace",
      description: "Your BuildTrail workspace is ready.",
      href: "/app",
      complete: true,
    },
    {
      key: "integration",
      title: "Connect an integration",
      description:
        "Add a signed webhook, SDK, API usage connector, GitHub or CSV import.",
      href: "/app/integrations",
      complete: counts.integrations > 0,
    },
    {
      key: "campaign",
      title: "Create a campaign",
      description:
        "Track a campaign and its sources so registrations can be attributed.",
      href: "/app/campaigns",
      complete: counts.campaigns > 0,
    },
    {
      key: "event",
      title: "Create an event",
      description: "Record an event, its organisers and its registrations.",
      href: "/app/events",
      complete: counts.events > 0,
    },
    {
      key: "ambassador",
      title: "Invite an ambassador",
      description:
        "Invite your first ambassador and send them a secure onboarding link.",
      href: "/app/ambassadors",
      complete: counts.ambassadors > 0,
    },
    {
      key: "team",
      title: "Invite a teammate",
      description: "Add an admin, manager, analyst or read-only teammate.",
      href: "/app/settings/team",
      complete: counts.members > 1,
    },
  ];
}
