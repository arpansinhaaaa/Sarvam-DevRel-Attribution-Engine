import { logger } from "@/lib/logger";
import { isSarvamConfigured, sarvamChatCompletion } from "./client";
import {
  DEFAULT_CHAT_MODEL_ID,
  DEFAULT_FALLBACK_CHAT_MODEL_ID,
  SARVAM_TASK_ROUTING,
} from "./models";

/**
 * The DevRel Copilot only answers allow-listed metric intents. It never
 * generates SQL and never receives raw names, emails, secrets or
 * participant timelines. SQL and the application compute every number;
 * the model only explains the supplied aggregates.
 */
export type CopilotIntent =
  | "top_ambassadors"
  | "top_sources"
  | "campaign_funnel"
  | "retention"
  | "geography"
  | "overview"
  | "recommendations"
  | "unsupported";

export type CopilotProvenance =
  | "verified"
  | "observed"
  | "derived"
  | "not_connected";

export type CopilotEvidence = {
  key: string;
  label: string;
  value: string;
  provenance: CopilotProvenance;
};

export type CopilotContext = {
  organisationName: string;
  periodLabel: string;
  telemetryConnected: boolean;
  totals: {
    totalAmbassadors: number;
    activeAmbassadors: number;
    events: number;
    uniqueRegistrations: number;
    attendance: number;
    attendanceConversionPercent: number | null;
    verifiedApiActivations: number | null;
    projectSubmissions: number;
    verifiedProjects: number;
    repeatParticipants: number;
  };
  topAmbassadors: Array<{
    displayName: string;
    score: number;
    evidenceCoverage: number;
    events: number;
    registrations: number;
    attendance: number;
    verifiedApiActivations: number;
  }>;
  campaigns: Array<{
    name: string;
    status: string;
    registrations: number;
    attendance: number;
    verifiedApiActivations: number;
    projectSubmissions: number;
    verifiedProjects: number;
  }>;
  attribution: {
    firstTouch: { attributed: number; unattributed: number };
    lastTouch: { attributed: number; unattributed: number };
    topSources: Array<{ label: string; total: number }>;
  };
  retention: {
    connected: boolean;
    cohorts: Array<{
      windowDays: number;
      cohortSize: number;
      retained: number;
      retentionRatePercent: number | null;
      incomplete: number;
    }>;
  };
  geography: {
    topStates: Array<{
      stateName: string;
      events: number;
      registrations: number;
      verifiedActivations: number;
    }>;
  };
};

export const COPILOT_SUGGESTED_QUESTIONS: Array<{
  intent: CopilotIntent;
  question: string;
}> = [
  {
    intent: "top_ambassadors",
    question: "Which ambassador should we feature this month?",
  },
  {
    intent: "top_sources",
    question: "Which source produced the most activated developers?",
  },
  {
    intent: "campaign_funnel",
    question: "Where did our campaigns lose people?",
  },
  {
    intent: "retention",
    question: "How is developer retention looking?",
  },
  {
    intent: "geography",
    question: "Which states are producing the most activity?",
  },
  {
    intent: "overview",
    question: "Give me an overview of our DevRel programme.",
  },
  {
    intent: "recommendations",
    question: "What should we do next to improve developer outcomes?",
  },
];

const INTENT_PATTERNS: Array<{ intent: CopilotIntent; pattern: RegExp }> = [
  {
    intent: "recommendations",
    pattern:
      /\b(recommend\w*|next steps?|what should (we|i) do|how (can|do) we improve|improve|advice|suggest\w*|prioriti[sz]e|action plan)\b/i,
  },
  {
    intent: "top_sources",
    pattern: /\b(source|channel|attribut|utm|referral|acquisition)\b/i,
  },
  {
    intent: "campaign_funnel",
    pattern: /\b(campaign|funnel|lose|lost|drop|conversion|convert)\b/i,
  },
  {
    intent: "retention",
    pattern: /\b(retention|retain|repeat|come back|return|churn)\b/i,
  },
  {
    intent: "geography",
    pattern: /\b(states?|cities?|city|geograph\w*|regions?|locations?|where are)\b/i,
  },
  {
    intent: "top_ambassadors",
    pattern: /\b(ambassador|feature|top|best|leader|who should)\b/i,
  },
  {
    intent: "overview",
    pattern: /\b(overview|summary|summar|how are we|overall|total|metrics|progress)\b/i,
  },
];

export function classifyCopilotQuestion(question: string): CopilotIntent {
  const text = question.trim();
  if (text.length === 0) return "unsupported";
  for (const entry of INTENT_PATTERNS) {
    if (entry.pattern.test(text)) return entry.intent;
  }
  return "unsupported";
}

function formatPercent(value: number | null): string {
  if (value === null) return "not available";
  return `${Math.round(value * 1000) / 10}%`;
}

function formatRate(part: number, whole: number): string {
  if (whole <= 0) return "not available";
  return `${Math.round((part / whole) * 1000) / 10}%`;
}

export function buildCopilotCaveats(context: CopilotContext): string[] {
  const caveats: string[] = [];
  if (!context.telemetryConnected) {
    caveats.push(
      "API telemetry is not connected, so verified API activations and retention are shown as not connected, not zero.",
    );
  }
  if (context.totals.events === 0) {
    caveats.push(
      "There are no approved or completed events yet, so campaign and funnel comparisons have little data.",
    );
  }
  if (
    context.attribution.firstTouch.attributed === 0 &&
    context.attribution.firstTouch.unattributed === 0
  ) {
    caveats.push("No attribution records exist yet.");
  }
  if (!context.retention.connected) {
    caveats.push("Retention cohorts are not connected yet.");
  }
  if (context.topAmbassadors.length === 0) {
    caveats.push("No ambassadors have recorded activity yet.");
  }
  caveats.push(
    "Simulated demo events are excluded from these numbers.",
  );
  return caveats;
}

export function buildCopilotEvidence(
  intent: CopilotIntent,
  context: CopilotContext,
): CopilotEvidence[] {
  const totals = context.totals;
  const overviewEvidence: CopilotEvidence[] = [
    {
      key: "total_ambassadors",
      label: "Ambassadors",
      value: String(totals.totalAmbassadors),
      provenance: "observed",
    },
    {
      key: "active_ambassadors",
      label: "Active ambassadors",
      value: String(totals.activeAmbassadors),
      provenance: "observed",
    },
    {
      key: "events",
      label: "Approved or completed events",
      value: String(totals.events),
      provenance: "observed",
    },
    {
      key: "unique_registrations",
      label: "Unique registrations",
      value: String(totals.uniqueRegistrations),
      provenance: "observed",
    },
    {
      key: "attendance",
      label: "Attendance",
      value: String(totals.attendance),
      provenance: "observed",
    },
    {
      key: "attendance_conversion",
      label: "Attendance conversion",
      value: formatPercent(totals.attendanceConversionPercent),
      provenance: "derived",
    },
    {
      key: "verified_api_activations",
      label: "Verified API activations",
      value: context.telemetryConnected
        ? String(totals.verifiedApiActivations ?? 0)
        : "not connected",
      provenance: context.telemetryConnected ? "verified" : "not_connected",
    },
    {
      key: "project_submissions",
      label: "Project submissions",
      value: String(totals.projectSubmissions),
      provenance: "observed",
    },
    {
      key: "verified_projects",
      label: "Verified projects",
      value: String(totals.verifiedProjects),
      provenance: "verified",
    },
  ];

  if (intent === "top_ambassadors") {
    return [
      ...context.topAmbassadors.slice(0, 3).map((ambassador, index) => ({
        key: `top_ambassador_${index + 1}`,
        label: `Top ambassador ${index + 1}`,
        value: `${ambassador.displayName} · score ${ambassador.score} · ${ambassador.events} events · ${ambassador.registrations} registrations · ${ambassador.verifiedApiActivations} verified activations`,
        provenance: "derived" as const,
      })),
      overviewEvidence[0],
      overviewEvidence[1],
    ];
  }

  if (intent === "top_sources") {
    return [
      ...context.attribution.topSources.slice(0, 3).map((source, index) => ({
        key: `top_source_${index + 1}`,
        label: `Top source ${index + 1}`,
        value: `${source.label} · ${source.total} attributed conversions`,
        provenance: "derived" as const,
      })),
      {
        key: "attributed_first_touch",
        label: "Attributed conversions (first touch)",
        value: String(context.attribution.firstTouch.attributed),
        provenance: "derived",
      },
      {
        key: "unattributed_first_touch",
        label: "Unattributed conversions (first touch)",
        value: String(context.attribution.firstTouch.unattributed),
        provenance: "derived",
      },
    ];
  }

  if (intent === "campaign_funnel") {
    return [
      ...context.campaigns.slice(0, 4).map((campaign, index) => ({
        key: `campaign_${index + 1}`,
        label: `Campaign ${index + 1}`,
        value: `${campaign.name} · ${campaign.registrations} registrations · ${campaign.attendance} attended · ${campaign.verifiedApiActivations} verified activations · ${campaign.verifiedProjects} verified projects`,
        provenance: "derived" as const,
      })),
      overviewEvidence[3],
      overviewEvidence[4],
      overviewEvidence[6],
    ];
  }

  if (intent === "retention") {
    if (!context.retention.connected) {
      return [
        {
          key: "retention",
          label: "Retention",
          value: "not connected",
          provenance: "not_connected",
        },
      ];
    }
    return context.retention.cohorts.map((cohort) => ({
      key: `retention_${cohort.windowDays}d`,
      label: `Day ${cohort.windowDays} retention`,
      value: `${formatPercent(cohort.retentionRatePercent)} · ${cohort.retained} of ${cohort.cohortSize} retained · ${cohort.incomplete} incomplete`,
      provenance: "derived" as const,
    }));
  }

  if (intent === "geography") {
    return context.geography.topStates.slice(0, 5).map((state, index) => ({
      key: `state_${index + 1}`,
      label: `State ${index + 1}`,
      value: `${state.stateName} · ${state.events} events · ${state.registrations} registrations · ${state.verifiedActivations} verified activations`,
      provenance: "derived" as const,
    }));
  }

  if (intent === "overview") {
    return overviewEvidence;
  }

  if (intent === "recommendations") {
    const evidence: CopilotEvidence[] = [...overviewEvidence];
    const topSource = context.attribution.topSources[0];
    if (topSource) {
      evidence.push({
        key: "top_source",
        label: "Top source",
        value: `${topSource.label} · ${topSource.total} attributed conversions`,
        provenance: "derived",
      });
    }
    const topAmbassador = context.topAmbassadors[0];
    if (topAmbassador) {
      evidence.push({
        key: "top_ambassador",
        label: "Top ambassador",
        value: `${topAmbassador.displayName} · score ${topAmbassador.score}`,
        provenance: "derived",
      });
    }
    if (context.retention.connected) {
      const cohort =
        context.retention.cohorts.find((item) => item.windowDays === 30) ??
        context.retention.cohorts[0];
      if (cohort) {
        evidence.push({
          key: `retention_${cohort.windowDays}d`,
          label: `Day ${cohort.windowDays} retention`,
          value: `${formatPercent(cohort.retentionRatePercent)} · ${cohort.retained} of ${cohort.cohortSize} retained · ${cohort.incomplete} incomplete`,
          provenance: "derived",
        });
      }
    } else {
      evidence.push({
        key: "retention",
        label: "Retention",
        value: "not connected",
        provenance: "not_connected",
      });
    }
    const campaign = context.campaigns.find(
      (item) => item.registrations > 0,
    );
    if (campaign) {
      evidence.push({
        key: "campaign_funnel",
        label: "Campaign funnel",
        value: `${campaign.name} · ${campaign.registrations} registrations · ${campaign.attendance} attended · ${campaign.verifiedApiActivations} verified activations · ${campaign.verifiedProjects} verified projects`,
        provenance: "derived",
      });
    }
    return evidence;
  }

  return [];
}

export function buildCopilotPrompt(input: {
  question: string;
  context: CopilotContext;
  evidence: CopilotEvidence[];
  caveats: string[];
}): string {
  return [
    `You are the DevRel Copilot for ${input.context.organisationName}.`,
    "Answer the manager's question using only the aggregates and evidence below.",
    "Never invent numbers, names, campaigns or sources. If the data is missing, say so.",
    "Do not approve, reject, or rank people as good or bad.",
    "When asked for recommendations, suggest at most 3 concrete next steps grounded in the evidence. Never promise outcomes.",
    "Keep the answer to 2 to 4 short sentences in simple English.",
    "Mention the period and any caveat that changes how the numbers should be read.",
    "",
    `Period: ${input.context.periodLabel}`,
    `Question: ${input.question}`,
    "",
    "Aggregates:",
    JSON.stringify(input.context, null, 2),
    "",
    "Evidence:",
    JSON.stringify(input.evidence, null, 2),
    "",
    "Caveats:",
    JSON.stringify(input.caveats, null, 2),
  ].join("\n");
}

export function buildDeterministicCopilotAnswer(input: {
  intent: CopilotIntent;
  context: CopilotContext;
}): string {
  const { intent, context } = input;
  const totals = context.totals;

  if (intent === "top_ambassadors") {
    if (context.topAmbassadors.length === 0) {
      return "There is not enough data to suggest an ambassador yet. No ambassador has recorded activity in this workspace.";
    }
    const top = context.topAmbassadors.slice(0, 3);
    const list = top
      .map(
        (ambassador) =>
          `${ambassador.displayName} (score ${ambassador.score}, ${ambassador.events} events, ${ambassador.registrations} registrations, ${ambassador.verifiedApiActivations} verified API activations)`,
      )
      .join("; ");
    return `Based on the current potential score, the top ambassadors are: ${list}. Check evidence coverage before featuring anyone.`;
  }

  if (intent === "top_sources") {
    if (context.attribution.topSources.length === 0) {
      return `No source attribution records exist yet. First-touch attribution shows ${context.attribution.firstTouch.attributed} attributed and ${context.attribution.firstTouch.unattributed} unattributed conversions.`;
    }
    const list = context.attribution.topSources
      .slice(0, 3)
      .map((source) => `${source.label} (${source.total} conversions)`)
      .join("; ");
    return `The top sources by first-touch attributed conversions are: ${list}. ${context.attribution.firstTouch.unattributed} conversions remain unattributed.`;
  }

  if (intent === "campaign_funnel") {
    if (context.campaigns.length === 0) {
      return "There are no campaigns yet, so there is no funnel to compare.";
    }
    const rows = context.campaigns
      .filter((campaign) => campaign.registrations > 0)
      .slice(0, 3)
      .map(
        (campaign) =>
          `${campaign.name}: ${campaign.registrations} registrations, ${campaign.attendance} attended (${formatRate(campaign.attendance, campaign.registrations)}), ${campaign.verifiedApiActivations} verified API activations (${formatRate(campaign.verifiedApiActivations, campaign.attendance)} of attendance), ${campaign.verifiedProjects} verified projects`,
      );
    if (rows.length === 0) {
      return "Campaigns exist, but none have registrations yet, so there is no funnel to compare.";
    }
    return `Campaign funnel snapshot: ${rows.join("; ")}. The largest drop is usually between registrations and attendance, or between attendance and verified API activation.`;
  }

  if (intent === "retention") {
    if (!context.retention.connected) {
      return "Retention is not connected yet. Connect API telemetry so verified API activation and repeat usage can be measured. Missing telemetry is not treated as zero.";
    }
    const rows = context.retention.cohorts
      .map(
        (cohort) =>
          `Day ${cohort.windowDays}: ${formatPercent(cohort.retentionRatePercent)} (${cohort.retained} of ${cohort.cohortSize} retained, ${cohort.incomplete} incomplete)`,
      )
      .join("; ");
    return `Retention cohorts: ${rows}. Incomplete observation windows are not counted as inactive.`;
  }

  if (intent === "geography") {
    if (context.geography.topStates.length === 0) {
      return "There is no geography data yet. Add ambassador locations and events to see state-level activity.";
    }
    const rows = context.geography.topStates
      .slice(0, 5)
      .map(
        (state) =>
          `${state.stateName} (${state.events} events, ${state.registrations} registrations, ${state.verifiedActivations} verified activations)`,
      )
      .join("; ");
    return `Top states by activity: ${rows}.`;
  }

  if (intent === "overview") {
    return `In this workspace there are ${totals.totalAmbassadors} ambassadors (${totals.activeAmbassadors} active), ${totals.events} approved or completed events, ${totals.uniqueRegistrations} unique registrations, ${totals.attendance} attendees (${formatPercent(totals.attendanceConversionPercent)} attendance conversion), ${context.telemetryConnected ? `${totals.verifiedApiActivations ?? 0} verified API activations` : "API telemetry not connected"}, ${totals.projectSubmissions} project submissions and ${totals.verifiedProjects} verified projects.`;
  }

  if (intent === "recommendations") {
    const steps: string[] = [];
    if (!context.telemetryConnected) {
      steps.push(
        "connect API telemetry so verified API activations and retention can be measured instead of shown as not connected",
      );
    }
    if (totals.events === 0) {
      steps.push(
        "run an event and record registrations and attendance so the funnel has data",
      );
    } else if (
      totals.attendanceConversionPercent !== null &&
      totals.attendanceConversionPercent < 50
    ) {
      steps.push(
        `follow up with registrants before events: attendance conversion is ${formatPercent(totals.attendanceConversionPercent)}`,
      );
    }
    const topSource = context.attribution.topSources[0];
    if (topSource) {
      steps.push(
        `double down on ${topSource.label}, the top source with ${topSource.total} attributed conversions`,
      );
    } else if (context.attribution.firstTouch.unattributed > 0) {
      steps.push(
        "add campaign sources and tracking links so more conversions are attributed instead of unattributed",
      );
    }
    if (context.retention.connected) {
      const cohort =
        context.retention.cohorts.find((item) => item.windowDays === 30) ??
        context.retention.cohorts[0];
      if (
        cohort &&
        cohort.retentionRatePercent !== null &&
        cohort.retentionRatePercent < 30
      ) {
        steps.push(
          `build a follow-up loop for activated developers: Day ${cohort.windowDays} retention is ${formatPercent(cohort.retentionRatePercent)}`,
        );
      }
    }
    if (totals.projectSubmissions > totals.verifiedProjects) {
      const pending = totals.projectSubmissions - totals.verifiedProjects;
      steps.push(
        `review ${pending} pending project submission${pending === 1 ? "" : "s"} so verified builders are counted`,
      );
    }
    if (steps.length === 0) {
      return "There is not enough data to recommend a next step yet. Record events, registrations and verified API activity first, then ask again.";
    }
    return `Grounded next steps from the current aggregates: ${steps.slice(0, 3).join("; ")}. These are suggestions from stored data, not predictions. Simulated demo events are excluded.`;
  }

  return "I can answer questions about top ambassadors, sources, campaign funnels, retention, geography, recommendations and the overall programme. Try one of the suggested questions.";
}

export type CopilotModelResult = {
  answer: string;
  modelId: string;
  liveModelCall: boolean;
  usedFallback: boolean;
  caveats: string[];
};

/**
 * Runs the Copilot answer through Sarvam 105B with a Token Factory
 * fallback. When Sarvam is not configured or every model call fails, it
 * returns a clearly labelled deterministic answer built from the same
 * aggregates, so the UI never claims a live call that did not happen.
 */
export async function runCopilotAnswer(input: {
  question: string;
  intent: CopilotIntent;
  context: CopilotContext;
  evidence: CopilotEvidence[];
  primaryModel?: string;
  fallbackModel?: string;
}): Promise<CopilotModelResult> {
  const caveats = buildCopilotCaveats(input.context);
  const deterministic = buildDeterministicCopilotAnswer({
    intent: input.intent,
    context: input.context,
  });

  if (!isSarvamConfigured() || input.intent === "unsupported") {
    return {
      answer: deterministic,
      modelId: "deterministic-fallback",
      liveModelCall: false,
      usedFallback: false,
      caveats,
    };
  }

  const routing = SARVAM_TASK_ROUTING.copilot;
  const primaryModel =
    input.primaryModel ??
    process.env.SARVAM_MODEL_105B ??
    routing.primary ??
    DEFAULT_CHAT_MODEL_ID;
  const fallbackModel =
    input.fallbackModel ??
    process.env.SARVAM_TOKEN_FACTORY_MODEL ??
    routing.fallback ??
    DEFAULT_FALLBACK_CHAT_MODEL_ID;
  const prompt = buildCopilotPrompt({
    question: input.question,
    context: input.context,
    evidence: input.evidence,
    caveats,
  });
  const messages = [
    {
      role: "system" as const,
      content:
        "You are a DevRel analyst. You explain supplied aggregates and never invent numbers or names.",
    },
    { role: "user" as const, content: prompt },
  ];

  try {
    let chat;
    let usedFallback = false;
    try {
      chat = await sarvamChatCompletion({
        model: primaryModel,
        messages,
        maxTokens: 400,
      });
    } catch {
      usedFallback = true;
      chat = await sarvamChatCompletion({
        model: fallbackModel,
        messages,
        maxTokens: 400,
      });
    }
    return {
      answer: chat.content,
      modelId: chat.model,
      liveModelCall: true,
      usedFallback,
      caveats,
    };
  } catch (error) {
    logger.warn(
      "Sarvam Copilot failed; keeping the deterministic fallback.",
      { error },
    );
    return {
      answer: deterministic,
      modelId: "deterministic-fallback",
      liveModelCall: false,
      usedFallback: false,
      caveats,
    };
  }
}
