import { isVerifiedApiActivation } from "@/lib/events";

export type JourneyStepCategory =
  | "discovery"
  | "registration"
  | "account"
  | "api"
  | "usage"
  | "github"
  | "project"
  | "verification"
  | "attendance"
  | "retention";

export type JourneyProvenance = {
  sourceType: string;
  verificationStatus: string;
  label: string;
};

export type JourneyStep = {
  id: string;
  occurredAt: string;
  category: JourneyStepCategory;
  title: string;
  description: string;
  provenance: JourneyProvenance;
  evidence: {
    campaignName: string | null;
    sourceLabel: string | null;
    eventName: string | null;
    integrationName: string | null;
    link: string | null;
    metadata: Record<string, string | number | boolean | null>;
  };
  simulated: boolean;
};

export type JourneyCanonicalEvent = {
  id: string;
  eventName: string;
  occurredAt: Date;
  sourceType: string;
  verificationStatus: string;
  campaignId: string | null;
  campaignSourceId: string | null;
  eventRecordId: string | null;
  integrationId: string | null;
  metadata: Record<string, string | number | boolean | null>;
};

export type JourneyRegistration = {
  id: string;
  registeredAt: Date;
  eventId: string | null;
  eventName: string | null;
  campaignId: string | null;
  campaignName: string | null;
  campaignSourceId: string | null;
  sourceLabel: string | null;
};

export type JourneyAttendance = {
  id: string;
  checkedInAt: Date;
  eventId: string;
  eventName: string | null;
  method: string | null;
};

export type JourneyProjectSubmission = {
  id: string;
  submittedAt: Date;
  status: string;
  repositoryUrl: string | null;
  demoUrl: string | null;
  description: string | null;
  eventId: string | null;
  campaignId: string | null;
};

export type JourneyGithubRepository = {
  id: string;
  linkedAt: Date;
  fullName: string;
  htmlUrl: string | null;
  isDemo: boolean;
};

export type JourneyAttribution = {
  id: string;
  model: string;
  campaignName: string | null;
  sourceLabel: string | null;
  conversionEventName: string | null;
  calculatedAt: string;
};

export type JourneyBuildInput = {
  canonicalEvents: JourneyCanonicalEvent[];
  registrations: JourneyRegistration[];
  attendance: JourneyAttendance[];
  projectSubmissions: JourneyProjectSubmission[];
  githubRepositories: JourneyGithubRepository[];
  campaignNames: Record<string, string>;
  sourceLabels: Record<string, string>;
  integrationNames: Record<string, string>;
};

const EVENT_DESCRIPTIONS: Record<
  string,
  { category: JourneyStepCategory; title: string }
> = {
  landing_page_visit: {
    category: "discovery",
    title: "Visited landing page",
  },
  registration_completed: {
    category: "registration",
    title: "Completed registration",
  },
  developer_account_created: {
    category: "account",
    title: "Created developer account",
  },
  developer_onboarding_started: {
    category: "account",
    title: "Started onboarding",
  },
  developer_onboarding_completed: {
    category: "account",
    title: "Completed onboarding",
  },
  api_key_created: { category: "api", title: "Created API key" },
  first_api_call_succeeded: {
    category: "api",
    title: "First successful API call",
  },
  api_call_succeeded: { category: "usage", title: "Successful API call" },
  api_call_failed: { category: "usage", title: "Failed API call" },
  repeated_api_usage: { category: "usage", title: "Repeated API usage" },
  project_created: { category: "project", title: "Created a project" },
  github_repository_linked: {
    category: "github",
    title: "Linked GitHub repository",
  },
  github_commit_observed: {
    category: "github",
    title: "GitHub commit observed",
  },
  github_pull_request_observed: {
    category: "github",
    title: "GitHub pull request observed",
  },
  github_release_observed: {
    category: "github",
    title: "GitHub release observed",
  },
  project_submitted: { category: "project", title: "Submitted a project" },
  project_verified: { category: "verification", title: "Project verified" },
  contribution_made: { category: "project", title: "Contribution made" },
  developer_returned: {
    category: "retention",
    title: "Returned to the platform",
  },
};

const CATEGORY_ORDER: Record<JourneyStepCategory, number> = {
  discovery: 0,
  registration: 1,
  account: 2,
  api: 3,
  usage: 4,
  github: 5,
  project: 6,
  verification: 7,
  attendance: 8,
  retention: 9,
};

const DEDUPE_WINDOW_MS = 5 * 60_000;

export function provenanceLabel(verificationStatus: string): string {
  switch (verificationStatus) {
    case "integration_verified":
      return "Integration verified";
    case "admin_verified":
      return "Admin verified";
    case "observed":
      return "Observed";
    case "participant_reported":
      return "Participant reported";
    case "imported":
      return "Imported";
    case "simulated":
      return "Simulated";
    default:
      return verificationStatus.replaceAll("_", " ");
  }
}

export function describeCanonicalEvent(eventName: string): {
  category: JourneyStepCategory;
  title: string;
} {
  return (
    EVENT_DESCRIPTIONS[eventName] ?? {
      category: "usage",
      title: eventName.replaceAll("_", " "),
    }
  );
}

function describeMetadata(
  metadata: Record<string, string | number | boolean | null>,
): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(metadata)) {
    if (value === null || value === "") continue;
    parts.push(`${key.replaceAll("_", " ")}: ${String(value)}`);
    if (parts.length >= 4) break;
  }
  return parts.join(" · ");
}

function hasCanonicalEventNear(
  events: JourneyCanonicalEvent[],
  eventName: string,
  at: Date,
  eventRecordId?: string | null,
): boolean {
  return events.some(
    (event) =>
      event.eventName === eventName &&
      ((eventRecordId && event.eventRecordId === eventRecordId) ||
        Math.abs(event.occurredAt.getTime() - at.getTime()) <=
          DEDUPE_WINDOW_MS),
  );
}

/**
 * A project can be approved long after it was submitted, so the canonical
 * project_verified event may fall outside the near-submission dedupe window.
 * Match it by the stored project id as well as by proximity.
 */
function hasCanonicalProjectVerified(
  events: JourneyCanonicalEvent[],
  submission: JourneyProjectSubmission,
): boolean {
  return events.some(
    (event) =>
      event.eventName === "project_verified" &&
      (event.metadata.project === submission.id ||
        event.metadata.project_id === submission.id ||
        Math.abs(event.occurredAt.getTime() - submission.submittedAt.getTime()) <=
          DEDUPE_WINDOW_MS),
  );
}

/**
 * Builds a chronological developer journey from stored records only.
 * Every step carries provenance and verification status. Relationships
 * that are not stored are not invented.
 */
export function buildJourneySteps(input: JourneyBuildInput): JourneyStep[] {
  const steps: JourneyStep[] = [];

  for (const event of input.canonicalEvents) {
    const info = describeCanonicalEvent(event.eventName);
    const metadataText = describeMetadata(event.metadata);
    steps.push({
      id: `canonical:${event.id}`,
      occurredAt: event.occurredAt.toISOString(),
      category: info.category,
      title: info.title,
      description:
        metadataText || `Event ${event.eventName.replaceAll("_", " ")}`,
      provenance: {
        sourceType: event.sourceType,
        verificationStatus: event.verificationStatus,
        label: provenanceLabel(event.verificationStatus),
      },
      evidence: {
        campaignName: event.campaignId
          ? input.campaignNames[event.campaignId] ?? null
          : null,
        sourceLabel: event.campaignSourceId
          ? input.sourceLabels[event.campaignSourceId] ?? null
          : null,
        eventName: event.eventName,
        integrationName: event.integrationId
          ? input.integrationNames[event.integrationId] ?? null
          : null,
        link: null,
        metadata: event.metadata,
      },
      simulated:
        event.sourceType === "simulated" ||
        event.verificationStatus === "simulated",
    });
  }

  // Campaign discovery comes from the earliest stored campaign or source
  // link on a canonical event or registration. If none exists, skip it.
  const discoveryCandidates: Array<{
    at: Date;
    campaignId: string | null;
    campaignSourceId: string | null;
    provenance: JourneyProvenance;
    simulated: boolean;
  }> = [];
  for (const event of input.canonicalEvents) {
    if (event.campaignId || event.campaignSourceId) {
      discoveryCandidates.push({
        at: event.occurredAt,
        campaignId: event.campaignId,
        campaignSourceId: event.campaignSourceId,
        provenance: {
          sourceType: event.sourceType,
          verificationStatus: event.verificationStatus,
          label: provenanceLabel(event.verificationStatus),
        },
        simulated:
          event.sourceType === "simulated" ||
          event.verificationStatus === "simulated",
      });
    }
  }
  for (const registration of input.registrations) {
    if (registration.campaignId || registration.campaignSourceId) {
      discoveryCandidates.push({
        at: registration.registeredAt,
        campaignId: registration.campaignId,
        campaignSourceId: registration.campaignSourceId,
        provenance: {
          sourceType: "native",
          verificationStatus: "observed",
          label: provenanceLabel("observed"),
        },
        simulated: false,
      });
    }
  }
  discoveryCandidates.sort((a, b) => a.at.getTime() - b.at.getTime());
  const discovery = discoveryCandidates[0];
  if (discovery) {
    const campaignName = discovery.campaignId
      ? input.campaignNames[discovery.campaignId] ?? null
      : null;
    const sourceLabel = discovery.campaignSourceId
      ? input.sourceLabels[discovery.campaignSourceId] ?? null
      : null;
    const parts = [campaignName, sourceLabel].filter(Boolean);
    steps.push({
      id: `discovery:${discovery.campaignId ?? "none"}:${discovery.campaignSourceId ?? "none"}`,
      occurredAt: discovery.at.toISOString(),
      category: "discovery",
      title: "Campaign discovery",
      description:
        parts.length > 0
          ? `First seen through ${parts.join(" / ")}.`
          : "First seen through a campaign.",
      provenance: discovery.provenance,
      evidence: {
        campaignName,
        sourceLabel,
        eventName: null,
        integrationName: null,
        link: null,
        metadata: {},
      },
      simulated: discovery.simulated,
    });
  }

  for (const registration of input.registrations) {
    if (
      hasCanonicalEventNear(
        input.canonicalEvents,
        "registration_completed",
        registration.registeredAt,
        registration.eventId,
      )
    ) {
      continue;
    }
    steps.push({
      id: `registration:${registration.id}`,
      occurredAt: registration.registeredAt.toISOString(),
      category: "registration",
      title: "Registered for event",
      description: registration.eventName
        ? `Registered for ${registration.eventName}.`
        : "Registered for an event.",
      provenance: {
        sourceType: "native",
        verificationStatus: "observed",
        label: provenanceLabel("observed"),
      },
      evidence: {
        campaignName: registration.campaignName,
        sourceLabel: registration.sourceLabel,
        eventName: registration.eventName,
        integrationName: null,
        link: null,
        metadata: {},
      },
      simulated: false,
    });
  }

  for (const attendance of input.attendance) {
    steps.push({
      id: `attendance:${attendance.id}`,
      occurredAt: attendance.checkedInAt.toISOString(),
      category: "attendance",
      title: "Attended event",
      description: [
        attendance.eventName ? `Attended ${attendance.eventName}.` : "Attended an event.",
        attendance.method ? `Check-in method: ${attendance.method}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
      provenance: {
        sourceType: "native",
        verificationStatus: "observed",
        label: provenanceLabel("observed"),
      },
      evidence: {
        campaignName: null,
        sourceLabel: null,
        eventName: attendance.eventName,
        integrationName: null,
        link: null,
        metadata: attendance.method ? { method: attendance.method } : {},
      },
      simulated: false,
    });
  }

  for (const submission of input.projectSubmissions) {
    if (
      !hasCanonicalEventNear(
        input.canonicalEvents,
        "project_submitted",
        submission.submittedAt,
      )
    ) {
      steps.push({
        id: `submission:${submission.id}`,
        occurredAt: submission.submittedAt.toISOString(),
        category: "project",
        title: "Submitted project",
        description: [
          `Status: ${submission.status.replaceAll("_", " ")}.`,
          submission.description ?? "",
        ]
          .filter(Boolean)
          .join(" "),
        provenance: {
          sourceType: "native",
          verificationStatus: "observed",
          label: provenanceLabel("observed"),
        },
        evidence: {
          campaignName: submission.campaignId
            ? input.campaignNames[submission.campaignId] ?? null
            : null,
          sourceLabel: null,
          eventName: "project_submitted",
          integrationName: null,
          link: submission.repositoryUrl ?? submission.demoUrl ?? null,
          metadata: {},
        },
        simulated: false,
      });
    }
    if (
      submission.status === "approved" &&
      !hasCanonicalProjectVerified(input.canonicalEvents, submission)
    ) {
      steps.push({
        id: `submission-verified:${submission.id}`,
        occurredAt: submission.submittedAt.toISOString(),
        category: "verification",
        title: "Project verified",
        description: "A human reviewer approved this project.",
        provenance: {
          sourceType: "admin",
          verificationStatus: "admin_verified",
          label: provenanceLabel("admin_verified"),
        },
        evidence: {
          campaignName: submission.campaignId
            ? input.campaignNames[submission.campaignId] ?? null
            : null,
          sourceLabel: null,
          eventName: "project_verified",
          integrationName: null,
          link: submission.repositoryUrl ?? submission.demoUrl ?? null,
          metadata: {},
        },
        simulated: false,
      });
    }
  }

  for (const repository of input.githubRepositories) {
    if (
      hasCanonicalEventNear(
        input.canonicalEvents,
        "github_repository_linked",
        repository.linkedAt,
      )
    ) {
      continue;
    }
    steps.push({
      id: `github:${repository.id}`,
      occurredAt: repository.linkedAt.toISOString(),
      category: "github",
      title: "Linked GitHub repository",
      description: repository.isDemo
        ? `${repository.fullName} (demo mode).`
        : repository.fullName,
      provenance: {
        sourceType: "native",
        verificationStatus: "observed",
        label: provenanceLabel("observed"),
      },
      evidence: {
        campaignName: null,
        sourceLabel: null,
        eventName: "github_repository_linked",
        integrationName: null,
        link: repository.htmlUrl,
        metadata: repository.isDemo ? { demo_mode: true } : {},
      },
      simulated: false,
    });
  }

  return steps.sort((a, b) => {
    const timeDiff =
      new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime();
    if (timeDiff !== 0) return timeDiff;
    return CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
  });
}

export function summarizeJourney(input: {
  steps: JourneyStep[];
  canonicalEvents: JourneyCanonicalEvent[];
  projectSubmissions: JourneyProjectSubmission[];
}): {
  totalSteps: number;
  firstSeenAt: string | null;
  lastSeenAt: string | null;
  verifiedApiActivations: number;
  projectSubmissions: number;
  verifiedProjects: number;
  simulatedSteps: number;
} {
  const sorted = [...input.steps].sort(
    (a, b) =>
      new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
  );
  const verifiedApiActivations = input.canonicalEvents.filter((event) =>
    isVerifiedApiActivation({
      eventName: event.eventName,
      sourceType: event.sourceType,
      verificationStatus: event.verificationStatus,
    }),
  ).length;
  return {
    totalSteps: input.steps.length,
    firstSeenAt: sorted[0]?.occurredAt ?? null,
    lastSeenAt: sorted[sorted.length - 1]?.occurredAt ?? null,
    verifiedApiActivations,
    projectSubmissions: input.projectSubmissions.length,
    verifiedProjects: input.projectSubmissions.filter(
      (submission) => submission.status === "approved",
    ).length,
    simulatedSteps: input.steps.filter((step) => step.simulated).length,
  };
}
