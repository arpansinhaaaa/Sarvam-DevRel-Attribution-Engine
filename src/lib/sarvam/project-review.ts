import { logger } from "@/lib/logger";
import {
  hasProjectEvidence,
  type ProjectClassification,
  type ProjectReviewAssistance,
  type ProjectReviewFlag,
  type ProjectReviewRecommendation,
  type ProjectReviewRubricItem,
} from "@/lib/projects";
import {
  isSarvamConfigured,
  sarvamDecision,
  type SarvamDecisionAnswer,
  type SarvamDecisionQuestion,
} from "./client";
import { DEFAULT_PRISM_MODEL_ID } from "./models";

export const PROJECT_REVIEW_RUBRIC_VERSION = "project-review-v1";

export type ProjectReviewLiveInput = {
  repositoryUrl?: string | null;
  demoUrl?: string | null;
  description?: string | null;
  status: string;
  previousReviewCount: number;
  hasLinkedGithubRepository: boolean;
  prismModel?: string;
};

const CLASSIFICATIONS: ProjectClassification[] = [
  "verified_builder_candidate",
  "promising",
  "needs_more_evidence",
  "not_eligible",
];

const RECOMMENDATIONS: ProjectReviewRecommendation[] = [
  "approve",
  "request_changes",
  "reject",
];

function hostOf(url?: string | null): string | null {
  const value = url?.trim();
  if (!value) return null;
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function asClassification(value: string | undefined): ProjectClassification {
  return CLASSIFICATIONS.includes(value as ProjectClassification)
    ? (value as ProjectClassification)
    : "needs_more_evidence";
}

function asRecommendation(
  value: string | undefined,
): ProjectReviewRecommendation {
  return RECOMMENDATIONS.includes(value as ProjectReviewRecommendation)
    ? (value as ProjectReviewRecommendation)
    : "request_changes";
}

/**
 * Compact, aggregate-only state sent to Sarvam Prism. No names, emails,
 * full URLs or secrets leave the server; only hosts and presence flags.
 */
export function buildProjectReviewState(
  input: ProjectReviewLiveInput,
): Record<string, unknown> {
  const description = (input.description ?? "").trim();
  return {
    hasRepositoryUrl: Boolean(input.repositoryUrl?.trim()),
    hasDemoUrl: Boolean(input.demoUrl?.trim()),
    repositoryHost: hostOf(input.repositoryUrl),
    demoHost: hostOf(input.demoUrl),
    hasDescription: description.length > 0,
    descriptionLength: description.length,
    description: description.slice(0, 1000),
    status: input.status,
    previousReviewCount: input.previousReviewCount,
    hasLinkedGithubRepository: input.hasLinkedGithubRepository,
  };
}

export function buildProjectReviewQuestions(): Record<
  string,
  SarvamDecisionQuestion
> {
  return {
    evidence_complete: {
      type: "noul",
      instructions:
        "Is the submission evidence complete enough for a manager to review?",
      criteria: {
        true: "The submission has a repository URL or live demo URL and a clear description.",
        false: "Evidence is missing or too thin to review.",
      },
    },
    needs_follow_up: {
      type: "noul",
      instructions:
        "Does this submission need follow-up before a manager can approve it?",
      criteria: {
        true: "Evidence is missing, the description is unclear, or the repository is not linked.",
        false: "The submission is complete enough to approve.",
      },
    },
    classification: {
      type: "choice",
      instructions: "What is the best draft classification for this submission?",
      criteria: {
        verified_builder_candidate:
          "Strong evidence: repository or demo plus a clear description and linked GitHub activity.",
        promising: "Some evidence is present but one signal is missing.",
        needs_more_evidence: "Critical evidence is missing.",
        not_eligible: "The submission does not meet the programme criteria.",
      },
    },
    recommendation: {
      type: "choice",
      instructions: "What is the best draft recommendation for the manager?",
      criteria: {
        approve: "Evidence is complete and consistent.",
        request_changes: "Evidence is missing or needs clarification.",
        reject: "The submission is not eligible.",
      },
    },
  };
}

export function mapProjectDecisionFlags(
  answers: Record<string, SarvamDecisionAnswer>,
): ProjectReviewFlag[] {
  const flags: ProjectReviewFlag[] = [];
  const evidence = answers.evidence_complete;
  if (evidence?.type === "noul") {
    flags.push({
      question: "Is the evidence complete?",
      answer: evidence.noul >= 0.5 ? "yes" : "no",
      probability: Number(evidence.noul.toFixed(3)),
    });
  }
  const needs = answers.needs_follow_up;
  if (needs?.type === "noul") {
    flags.push({
      question: "Does this submission need follow-up?",
      answer: needs.noul >= 0.5 ? "yes" : "no",
      probability: Number(needs.noul.toFixed(3)),
    });
  }
  const classification = answers.classification;
  if (classification?.type === "choice") {
    flags.push({
      question: "Suggested classification",
      answer: classification.choice.replaceAll("_", " "),
      probability: Number(
        (
          classification.probabilities[classification.choice] ??
          classification.confidence
        ).toFixed(3),
      ),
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

/**
 * Deterministic draft used when Sarvam is not configured or the Prism call
 * fails. It never claims a live model call and never approves a project.
 */
export function buildProjectReviewDraft(
  input: ProjectReviewLiveInput,
): ProjectReviewAssistance {
  const hasRepository = Boolean(input.repositoryUrl?.trim());
  const hasDemo = Boolean(input.demoUrl?.trim());
  const description = (input.description ?? "").trim();
  const hasDescription = description.length >= 20;
  const hasGithub = input.hasLinkedGithubRepository;
  const rubric: ProjectReviewRubricItem[] = [
    {
      key: "repository_url",
      label: "Repository URL supplied",
      present: hasRepository,
      weight: 35,
    },
    {
      key: "demo_url",
      label: "Live demo URL supplied",
      present: hasDemo,
      weight: 25,
    },
    {
      key: "description",
      label: "Description supplied",
      present: hasDescription,
      weight: 20,
    },
    {
      key: "github_repository",
      label: "Linked GitHub repository",
      present: hasGithub,
      weight: 20,
    },
  ];
  const score = rubric
    .filter((item) => item.present)
    .reduce((sum, item) => sum + item.weight, 0);
  const evidencePresent = hasProjectEvidence({
    repositoryUrl: input.repositoryUrl,
    demoUrl: input.demoUrl,
  });
  let classification: ProjectClassification;
  if (!evidencePresent) classification = "needs_more_evidence";
  else if (score >= 80) classification = "verified_builder_candidate";
  else if (score >= 50) classification = "promising";
  else classification = "needs_more_evidence";
  const recommendation: ProjectReviewRecommendation =
    classification === "verified_builder_candidate"
      ? "approve"
      : "request_changes";
  const reasons: string[] = [];
  if (!hasRepository) reasons.push("No repository URL supplied.");
  if (!hasDemo) reasons.push("No live demo URL supplied.");
  if (!hasDescription) {
    reasons.push("Description is missing or shorter than 20 characters.");
  }
  if (!hasGithub) {
    reasons.push("No linked GitHub repository found for this developer.");
  }
  if (reasons.length === 0) {
    reasons.push(
      "Repository, demo, description and linked GitHub repository are all present.",
    );
  }
  reasons.push(
    "GitHub activity is evidence of activity, not automatic proof of quality.",
  );
  const evidenceComplete = evidencePresent && hasDescription;
  const needsFollowUp = recommendation !== "approve";
  const flags: ProjectReviewFlag[] = [
    {
      question: "Is the evidence complete?",
      answer: evidenceComplete ? "yes" : "no",
      probability: 1,
    },
    {
      question: "Does this submission need follow-up?",
      answer: needsFollowUp ? "yes" : "no",
      probability: 1,
    },
    {
      question: "Suggested classification",
      answer: classification.replaceAll("_", " "),
      probability: 1,
    },
    {
      question: "Suggested recommendation",
      answer: recommendation.replaceAll("_", " "),
      probability: 1,
    },
  ];
  const summary = `Deterministic draft: ${rubric
    .map((item) => `${item.label.toLowerCase()}: ${item.present ? "yes" : "no"}`)
    .join(", ")}. Suggested classification: ${classification.replaceAll("_", " ")}. Suggested recommendation: ${recommendation.replaceAll("_", " ")}. A human reviewer makes the final decision.`;
  return {
    classification,
    recommendation,
    confidence: Math.round((score / 100) * 100) / 100,
    rubricVersion: PROJECT_REVIEW_RUBRIC_VERSION,
    modelId: "deterministic-fallback",
    liveModelCall: false,
    rubric,
    reasons,
    summary,
    flags,
  };
}

/**
 * Runs Prism for submission classification, evidence completeness and
 * review assistance. Returns null when Sarvam is not configured or the
 * call fails, so the deterministic draft stays in place.
 */
export async function runLiveProjectReview(
  input: ProjectReviewLiveInput,
): Promise<ProjectReviewAssistance | null> {
  if (!isSarvamConfigured()) return null;
  const prismModel =
    input.prismModel ?? process.env.SARVAM_PRISM_MODEL ?? DEFAULT_PRISM_MODEL_ID;
  const state = buildProjectReviewState(input);
  const questions = buildProjectReviewQuestions();
  try {
    const decision = await sarvamDecision({
      model: prismModel,
      state,
      questions,
    });
    const flags = mapProjectDecisionFlags(decision.answers);
    const classificationAnswer = decision.answers.classification;
    const recommendationAnswer = decision.answers.recommendation;
    const classification = asClassification(
      classificationAnswer?.type === "choice"
        ? classificationAnswer.choice
        : undefined,
    );
    const recommendation = asRecommendation(
      recommendationAnswer?.type === "choice"
        ? recommendationAnswer.choice
        : undefined,
    );
    const confidence =
      recommendationAnswer?.type === "choice"
        ? Number(
            (
              recommendationAnswer.probabilities[
                recommendationAnswer.choice
              ] ?? recommendationAnswer.confidence
            ).toFixed(3),
          )
        : 0.5;
    const draft = buildProjectReviewDraft(input);
    const summary = `Prism draft: classification ${classification.replaceAll("_", " ")} and recommendation ${recommendation.replaceAll("_", " ")}. ${flags
      .map(
        (flag) =>
          `${flag.question} ${flag.answer} (${Math.round(flag.probability * 100)}%)`,
      )
      .join("; ")}. A human reviewer makes the final decision.`;
    return {
      classification,
      recommendation,
      confidence,
      rubricVersion: PROJECT_REVIEW_RUBRIC_VERSION,
      modelId: decision.model,
      prismModelId: decision.model,
      liveModelCall: true,
      rubric: draft.rubric,
      reasons: draft.reasons,
      summary,
      flags,
    };
  } catch (error) {
    logger.warn(
      "Sarvam project review assistance failed; keeping the deterministic draft.",
      { prismModel, error },
    );
    return null;
  }
}

export async function buildProjectReviewAssistance(
  input: ProjectReviewLiveInput,
): Promise<ProjectReviewAssistance> {
  const draft = buildProjectReviewDraft(input);
  const live = await runLiveProjectReview(input);
  return live ?? draft;
}
