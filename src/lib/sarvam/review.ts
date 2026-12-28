import type {
  EventEvidence,
  EventReviewAgentResult,
  EventReviewFlag,
} from "@/db/schema/events";
import {
  buildEventReviewDraft,
  type EventReportClaimedCounts,
  type EventReportTrackedCounts,
} from "@/lib/events";
import { logger } from "@/lib/logger";
import {
  isSarvamConfigured,
  sarvamChatCompletion,
  sarvamDecision,
  type SarvamDecisionAnswer,
  type SarvamDecisionQuestion,
} from "./client";
import {
  DEFAULT_CHAT_MODEL_ID,
  DEFAULT_FALLBACK_CHAT_MODEL_ID,
  DEFAULT_PRISM_MODEL_ID,
  SARVAM_TASK_ROUTING,
} from "./models";

export type EventReviewLiveInput = {
  organisationId: string;
  evidence?: EventEvidence | null;
  reportText?: string | null;
  lessonsLearned?: string | null;
  claimed: EventReportClaimedCounts;
  tracked: EventReportTrackedCounts;
  primaryChatModel?: string;
  fallbackChatModel?: string;
  prismModel?: string;
};

/**
 * Compact, aggregate-only state sent to Sarvam Prism and 105B. No names,
 * emails, secrets or participant timelines leave the server.
 */
export function buildReviewState(
  input: EventReviewLiveInput,
): Record<string, unknown> {
  const draft = buildEventReviewDraft(input);
  return {
    rubric: draft.rubric.map((item) => ({
      label: item.label,
      present: item.present,
      weight: item.weight,
    })),
    crossChecks: draft.crossChecks.map((check) => ({
      label: check.label,
      claimed: check.claimed,
      tracked: check.tracked,
      consistent: check.consistent,
    })),
    claimed: input.claimed,
    tracked: input.tracked,
    reportText: (input.reportText ?? "").slice(0, 2000),
    lessonsLearned: (input.lessonsLearned ?? "").slice(0, 1000),
  };
}

export function buildReviewQuestions(): Record<string, SarvamDecisionQuestion> {
  return {
    needs_follow_up: {
      type: "noul",
      instructions:
        "Does this event report need follow-up before a manager can approve it?",
      criteria: {
        true: "Evidence is missing, numbers are inconsistent, or the report needs changes.",
        false: "The report is complete and consistent enough to approve.",
      },
    },
    evidence_complete: {
      type: "noul",
      instructions: "Is the evidence complete enough for a manager to review?",
    },
    numbers_consistent: {
      type: "noul",
      instructions:
        "Are the claimed numbers consistent with the tracked records?",
    },
    recommendation: {
      type: "choice",
      instructions: "What is the best draft recommendation for the manager?",
      criteria: {
        approve: "Evidence is complete and numbers are consistent.",
        request_changes:
          "Claimed numbers exceed tracked records or need correction.",
        needs_more_evidence: "Critical evidence is missing.",
      },
    },
  };
}

export function mapDecisionFlags(
  answers: Record<string, SarvamDecisionAnswer>,
): EventReviewFlag[] {
  const flags: EventReviewFlag[] = [];
  const needs = answers.needs_follow_up;
  if (needs?.type === "noul") {
    flags.push({
      question: "Does this report need follow-up?",
      answer: needs.noul >= 0.5 ? "yes" : "no",
      probability: Number(needs.noul.toFixed(3)),
    });
  }
  const evidence = answers.evidence_complete;
  if (evidence?.type === "noul") {
    flags.push({
      question: "Is the evidence complete?",
      answer: evidence.noul >= 0.5 ? "yes" : "no",
      probability: Number(evidence.noul.toFixed(3)),
    });
  }
  const numbers = answers.numbers_consistent;
  if (numbers?.type === "noul") {
    flags.push({
      question: "Are the claimed numbers consistent?",
      answer: numbers.noul >= 0.5 ? "yes" : "no",
      probability: Number(numbers.noul.toFixed(3)),
    });
  }
  const recommendation = answers.recommendation;
  if (recommendation?.type === "choice") {
    flags.push({
      question: "Suggested recommendation",
      answer: recommendation.choice.replaceAll("_", " "),
      probability: Number(
        (
          recommendation.probabilities[recommendation.choice] ??
          recommendation.confidence
        ).toFixed(3),
      ),
    });
  }
  return flags;
}

export function buildReviewSummaryPrompt(input: {
  state: Record<string, unknown>;
  flags: EventReviewFlag[];
  deterministicSummary: string;
}): string {
  return [
    "You are drafting an event report review summary for a DevRel manager.",
    "Use only the facts below. Do not invent numbers or names.",
    "Do not approve or reject. The manager decides.",
    "Write 2 to 4 short sentences in simple English.",
    "Mention missing evidence, inconsistent numbers and the suggested next step.",
    "",
    "Deterministic rubric summary:",
    input.deterministicSummary,
    "",
    "Structured flags:",
    JSON.stringify(input.flags),
    "",
    "Facts:",
    JSON.stringify(input.state),
  ].join("\n");
}

/**
 * Runs the live review agent: Prism for structured flags, then 105B (or the
 * organisation's chosen chat model) for the summary, with a Token Factory
 * fallback. Returns null when Sarvam is not configured or the call fails,
 * so the deterministic draft stays in place and no live call is claimed.
 */
export async function runLiveEventReview(
  input: EventReviewLiveInput,
): Promise<EventReviewAgentResult | null> {
  if (!isSarvamConfigured()) return null;

  const draft = buildEventReviewDraft(input);
  const state = buildReviewState(input);
  const questions = buildReviewQuestions();
  const prismModel =
    input.prismModel ?? process.env.SARVAM_PRISM_MODEL ?? DEFAULT_PRISM_MODEL_ID;
  const routing = SARVAM_TASK_ROUTING.event_review_summary;
  const primaryModel =
    input.primaryChatModel ??
    process.env.SARVAM_MODEL_105B ??
    routing.primary ??
    DEFAULT_CHAT_MODEL_ID;
  const fallbackModel =
    input.fallbackChatModel ??
    process.env.SARVAM_TOKEN_FACTORY_MODEL ??
    routing.fallback ??
    DEFAULT_FALLBACK_CHAT_MODEL_ID;

  try {
    const decision = await sarvamDecision({
      model: prismModel,
      state,
      questions,
    });
    const flags = mapDecisionFlags(decision.answers);
    const prompt = buildReviewSummaryPrompt({
      state,
      flags,
      deterministicSummary: draft.summary,
    });
    const messages = [
      {
        role: "system" as const,
        content:
          "You draft event report review summaries. You never invent numbers or names.",
      },
      { role: "user" as const, content: prompt },
    ];

    let chat;
    let usedFallback = false;
    try {
      chat = await sarvamChatCompletion({
        model: primaryModel,
        messages,
        maxTokens: 400,
      });
    } catch (error) {
      usedFallback = true;
      logger.warn(
        "Sarvam event review primary model failed; using the fallback model.",
        { primaryModel, fallbackModel, error },
      );
      chat = await sarvamChatCompletion({
        model: fallbackModel,
        messages,
        maxTokens: 400,
      });
    }

    return {
      ...draft,
      modelId: chat.model,
      prismModelId: decision.model,
      liveModelCall: true,
      usedFallback,
      flags,
      summary: chat.content,
    };
  } catch (error) {
    logger.warn(
      "Sarvam event review failed; keeping the deterministic fallback.",
      {
        organisationId: input.organisationId,
        prismModel,
        primaryModel,
        fallbackModel,
        error,
      },
    );
    return null;
  }
}
