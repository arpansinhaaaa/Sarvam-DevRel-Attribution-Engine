import type { ScoreFactorDetail } from "@/db/schema/scoring";

export const SCORE_FACTOR_KEYS = [
  "event_consistency",
  "attendance_conversion",
  "activated_developers",
  "project_submission_rate",
  "community_growth",
  "repeat_participants",
  "referral_network_growth",
] as const;

export type ScoreFactorKey = (typeof SCORE_FACTOR_KEYS)[number];

export const DEFAULT_SCORE_WEIGHTS: Record<ScoreFactorKey, number> = {
  event_consistency: 15,
  attendance_conversion: 15,
  activated_developers: 20,
  project_submission_rate: 15,
  community_growth: 10,
  repeat_participants: 15,
  referral_network_growth: 10,
};

export const SCORE_FACTOR_DEFINITIONS: Array<{
  key: ScoreFactorKey;
  label: string;
  description: string;
}> = [
  {
    key: "event_consistency",
    label: "Event consistency",
    description:
      "Approved events across active months, cadence and on-time reporting. Does not reward volume alone.",
  },
  {
    key: "attendance_conversion",
    label: "Attendance conversion",
    description:
      "Actual attendance divided by unique registrations, with a minimum sample threshold.",
  },
  {
    key: "activated_developers",
    label: "Activated developers",
    description:
      "Unique developers with verified API activation events. Insufficient data when telemetry is not connected.",
  },
  {
    key: "project_submission_rate",
    label: "Project submission rate",
    description:
      "Project submissions per approved event, normalised across the ambassador cohort.",
  },
  {
    key: "community_growth",
    label: "Community growth",
    description:
      "New participants attributed to the ambassador, normalised across the cohort.",
  },
  {
    key: "repeat_participants",
    label: "Repeat participants",
    description:
      "Participants with qualifying activity in more than one event, normalised across the cohort.",
  },
  {
    key: "referral_network_growth",
    label: "Referral network growth",
    description:
      "Explicit referral relationships only. Insufficient data when referral tracking has no records.",
  },
];

export const MIN_ATTENDANCE_CONVERSION_SAMPLE = 10;

export type ScoreFactorInput = {
  key: ScoreFactorKey;
  /** 0-100, or null when evidence is insufficient. */
  score: number | null;
  sourceMetric: string;
  explanation: string;
};

export type PotentialScoreResult = {
  score: number;
  evidenceCoverage: number;
  factors: Record<string, ScoreFactorDetail>;
  insufficientFactors: ScoreFactorKey[];
  explanation: string;
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function factorLabel(key: string): string {
  return (
    SCORE_FACTOR_DEFINITIONS.find((factor) => factor.key === key)?.label ??
    key.replaceAll("_", " ")
  );
}

/** Normalises configured weights to sum to 100. Falls back to defaults. */
export function normaliseWeights(
  weights: Partial<Record<ScoreFactorKey, number>>,
): Record<ScoreFactorKey, number> {
  const raw = SCORE_FACTOR_KEYS.map((key) =>
    Math.max(0, Number(weights[key] ?? 0)),
  );
  const total = raw.reduce((sum, value) => sum + value, 0);
  if (total <= 0) {
    return { ...DEFAULT_SCORE_WEIGHTS };
  }
  const result = {} as Record<ScoreFactorKey, number>;
  SCORE_FACTOR_KEYS.forEach((key, index) => {
    result[key] = (raw[index] / total) * 100;
  });
  return result;
}

/**
 * Percentile rank within a cohort (0-100). Ties share the same percentile
 * using the average rank of the tied group, so tied top performers never
 * collapse to 0. A single ambassador gets a neutral 50 so one record does
 * not dominate.
 */
export function percentileRank(value: number, cohort: number[]): number | null {
  const values = cohort.filter((item) => Number.isFinite(item));
  if (values.length === 0) return null;
  if (values.length === 1) return 50;
  const below = values.filter((item) => item < value).length;
  const equal = values.filter((item) => item === value).length;
  const averageRank = below + (equal > 0 ? (equal - 1) / 2 : -0.5);
  const percentile = (averageRank / (values.length - 1)) * 100;
  return Math.max(0, Math.min(100, percentile));
}

export function rateToScore(rate: number): number {
  return clamp(rate * 100, 0, 100);
}

/**
 * Transparent consistency metric: 50% active months, 30% cadence and 20%
 * on-time reporting. It does not simply reward many low-quality events.
 */
export function consistencyScore(input: {
  approvedEvents: number;
  activeMonths: number;
  onTimeReports: number;
  periodMonths: number;
}): number {
  const periodMonths = Math.max(1, input.periodMonths);
  const activeMonthsRatio = clamp(input.activeMonths / periodMonths, 0, 1);
  const cadenceRatio = clamp(input.approvedEvents / periodMonths, 0, 1);
  const onTimeRatio =
    input.approvedEvents > 0
      ? clamp(input.onTimeReports / input.approvedEvents, 0, 1)
      : 0;
  return (
    100 *
    (0.5 * activeMonthsRatio + 0.3 * cadenceRatio + 0.2 * onTimeRatio)
  );
}

function buildScoreExplanation(
  score: number,
  factors: Record<string, ScoreFactorDetail>,
  insufficientFactors: ScoreFactorKey[],
): string {
  const band =
    score >= 75
      ? "High potential"
      : score >= 50
        ? "Solid potential"
        : score >= 25
          ? "Developing potential"
          : "Early-stage potential";
  const available = SCORE_FACTOR_KEYS.filter(
    (key) => !factors[key]?.insufficientData,
  ).sort((a, b) => (factors[b]?.score ?? 0) - (factors[a]?.score ?? 0));
  const strongest = available
    .slice(0, 2)
    .map((key) => factorLabel(key).toLowerCase());
  const weakest = available[available.length - 1];
  const parts = [`${band} (${score.toFixed(1)}/100).`];
  if (strongest.length > 0) {
    parts.push(`Strongest factors: ${strongest.join(" and ")}.`);
  }
  if (weakest && available.length > 2) {
    parts.push(`Lowest available factor: ${factorLabel(weakest).toLowerCase()}.`);
  }
  if (insufficientFactors.length > 0) {
    parts.push(
      `Insufficient data for ${insufficientFactors
        .map((key) => factorLabel(key).toLowerCase())
        .join(", ")}.`,
    );
  } else {
    parts.push("All factors have sufficient evidence.");
  }
  parts.push(
    "This is a programme decision-support score, not an objective measure of a person's worth or ability.",
  );
  return parts.join(" ");
}

/**
 * Computes the 0-100 potential score. Missing factors are marked
 * insufficient and excluded from the weighted average; they never silently
 * become zero performance. Evidence coverage shows how much weight had
 * usable evidence.
 */
export function computePotentialScore(input: {
  factors: ScoreFactorInput[];
  weights?: Partial<Record<ScoreFactorKey, number>>;
}): PotentialScoreResult {
  const weights = normaliseWeights(input.weights ?? DEFAULT_SCORE_WEIGHTS);
  const factors: Record<string, ScoreFactorDetail> = {};
  const insufficientFactors: ScoreFactorKey[] = [];
  let weightedSum = 0;
  let availableWeight = 0;
  let totalWeight = 0;

  for (const key of SCORE_FACTOR_KEYS) {
    const weight = weights[key];
    totalWeight += weight;
    const factor = input.factors.find((item) => item.key === key);
    if (!factor || factor.score === null || !Number.isFinite(factor.score)) {
      insufficientFactors.push(key);
      factors[key] = {
        score: 0,
        weight: Number(weight.toFixed(1)),
        sourceMetric: factor?.sourceMetric ?? "Not observed",
        explanation:
          factor?.explanation ?? "Insufficient data for this factor.",
        insufficientData: true,
      };
      continue;
    }
    const score = clamp(factor.score, 0, 100);
    weightedSum += score * weight;
    availableWeight += weight;
    factors[key] = {
      score: Number(score.toFixed(1)),
      weight: Number(weight.toFixed(1)),
      sourceMetric: factor.sourceMetric,
      explanation: factor.explanation,
      insufficientData: false,
    };
  }

  const score = availableWeight > 0 ? weightedSum / availableWeight : 0;
  const evidenceCoverage =
    totalWeight > 0 ? (availableWeight / totalWeight) * 100 : 0;

  return {
    score: Number(score.toFixed(1)),
    evidenceCoverage: Number(evidenceCoverage.toFixed(1)),
    factors,
    insufficientFactors,
    explanation: buildScoreExplanation(
      Number(score.toFixed(1)),
      factors,
      insufficientFactors,
    ),
  };
}

export function computeRisingPotential(
  currentScore: number,
  previousScore: number | null,
): { delta: number | null; rising: boolean } {
  if (previousScore === null) {
    return { delta: null, rising: false };
  }
  const delta = Number((currentScore - previousScore).toFixed(1));
  return { delta, rising: delta > 0 };
}
