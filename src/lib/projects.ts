/**
 * Pure helpers for developer project submissions and human review.
 *
 * A project is only "verified" after a human reviewer approves it. GitHub
 * activity is evidence of activity, never automatic proof of quality.
 */

export const PROJECT_SUBMISSION_STATUSES = [
  "submitted",
  "under_review",
  "approved",
  "changes_requested",
  "not_eligible",
] as const;

export type ProjectSubmissionStatus =
  (typeof PROJECT_SUBMISSION_STATUSES)[number];

export const PROJECT_REVIEW_DECISIONS = [
  "start_review",
  "approve",
  "request_changes",
  "reject",
] as const;

export type ProjectReviewDecision =
  (typeof PROJECT_REVIEW_DECISIONS)[number];

export const PROJECT_REVIEW_DECISION_STATUS: Record<
  ProjectReviewDecision,
  ProjectSubmissionStatus
> = {
  start_review: "under_review",
  approve: "approved",
  request_changes: "changes_requested",
  reject: "not_eligible",
};

export function projectStatusLabel(status: string): string {
  switch (status) {
    case "submitted":
      return "Submitted";
    case "under_review":
      return "Under review";
    case "approved":
      return "Approved";
    case "changes_requested":
      return "Changes requested";
    case "not_eligible":
      return "Not eligible";
    default:
      return status.replaceAll("_", " ");
  }
}

export function isProjectReviewDecision(
  value: string,
): value is ProjectReviewDecision {
  return (PROJECT_REVIEW_DECISIONS as readonly string[]).includes(value);
}

export function projectStatusForDecision(
  decision: ProjectReviewDecision,
): ProjectSubmissionStatus {
  return PROJECT_REVIEW_DECISION_STATUS[decision];
}

/**
 * A submission needs at least one piece of evidence: a repository URL or a
 * live demo URL. A description alone is not verifiable evidence.
 */
export function hasProjectEvidence(input: {
  repositoryUrl?: string | null;
  demoUrl?: string | null;
}): boolean {
  return Boolean(input.repositoryUrl?.trim() || input.demoUrl?.trim());
}

export type ProjectReviewFlag = {
  question: string;
  answer: string;
  probability: number;
};

export type ProjectReviewRubricItem = {
  key: string;
  label: string;
  present: boolean;
  weight: number;
};

export type ProjectClassification =
  | "verified_builder_candidate"
  | "promising"
  | "needs_more_evidence"
  | "not_eligible";

export type ProjectReviewRecommendation =
  | "approve"
  | "request_changes"
  | "reject";

/**
 * Draft assistance from Prism or the deterministic fallback. It is stored
 * with a human review as assistance only; the human decision always wins.
 */
export type ProjectReviewAssistance = {
  classification: ProjectClassification;
  recommendation: ProjectReviewRecommendation;
  confidence: number;
  rubricVersion: string;
  modelId: string;
  prismModelId?: string;
  liveModelCall: boolean;
  rubric: ProjectReviewRubricItem[];
  reasons: string[];
  summary: string;
  flags: ProjectReviewFlag[];
};
