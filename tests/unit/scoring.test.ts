import { describe, expect, it } from "vitest";
import {
  computePotentialScore,
  computeRisingPotential,
  consistencyScore,
  DEFAULT_SCORE_WEIGHTS,
  normaliseWeights,
  percentileRank,
  rateToScore,
  SCORE_FACTOR_KEYS,
  type ScoreFactorInput,
} from "../../src/lib/scoring";

function fullFactors(score = 80): ScoreFactorInput[] {
  return SCORE_FACTOR_KEYS.map((key) => ({
    key,
    score,
    sourceMetric: "test metric",
    explanation: "test explanation",
  }));
}

describe("score weights", () => {
  it("defaults sum to 100", () => {
    const total = Object.values(DEFAULT_SCORE_WEIGHTS).reduce(
      (sum, value) => sum + value,
      0,
    );
    expect(total).toBe(100);
  });

  it("normalises configured weights to 100", () => {
    const weights = normaliseWeights({
      event_consistency: 1,
      attendance_conversion: 1,
      activated_developers: 2,
      project_submission_rate: 0,
      community_growth: 0,
      repeat_participants: 0,
      referral_network_growth: 0,
    });
    expect(weights.event_consistency).toBe(25);
    expect(weights.activated_developers).toBe(50);
  });

  it("falls back to defaults when all weights are zero", () => {
    expect(normaliseWeights({})).toEqual(DEFAULT_SCORE_WEIGHTS);
  });
});

describe("normalisation helpers", () => {
  it("computes percentile ranks with ties and a neutral single record", () => {
    expect(percentileRank(10, [10, 20, 30])).toBe(0);
    expect(percentileRank(20, [10, 20, 30])).toBe(50);
    expect(percentileRank(30, [10, 20, 30])).toBe(100);
    expect(percentileRank(20, [10, 20, 20, 30])).toBe(33.33333333333333);
    expect(percentileRank(5, [5])).toBe(50);
    expect(percentileRank(5, [])).toBeNull();
  });

  it("converts rates to 0-100 scores safely", () => {
    expect(rateToScore(0.75)).toBe(75);
    expect(rateToScore(1.5)).toBe(100);
    expect(rateToScore(-0.2)).toBe(0);
  });

  it("computes consistency from active months, cadence and on-time reporting", () => {
    expect(
      consistencyScore({
        approvedEvents: 3,
        activeMonths: 3,
        onTimeReports: 3,
        periodMonths: 3,
      }),
    ).toBe(100);
    expect(
      consistencyScore({
        approvedEvents: 0,
        activeMonths: 0,
        onTimeReports: 0,
        periodMonths: 3,
      }),
    ).toBe(0);
    const partial = consistencyScore({
      approvedEvents: 1,
      activeMonths: 1,
      onTimeReports: 1,
      periodMonths: 4,
    });
    expect(partial).toBeGreaterThan(0);
    expect(partial).toBeLessThan(50);
  });
});

describe("potential score", () => {
  it("computes a weighted score when all factors have evidence", () => {
    const result = computePotentialScore({ factors: fullFactors(80) });
    expect(result.score).toBe(80);
    expect(result.evidenceCoverage).toBe(100);
    expect(result.insufficientFactors).toEqual([]);
  });

  it("marks missing factors insufficient instead of zero performance", () => {
    const factors = fullFactors(80).map((factor) =>
      factor.key === "activated_developers"
        ? {
            ...factor,
            score: null,
            sourceMetric: "Not connected",
            explanation: "API telemetry is not connected.",
          }
        : factor,
    );
    const result = computePotentialScore({ factors });
    expect(result.score).toBe(80);
    expect(result.evidenceCoverage).toBe(80);
    expect(result.insufficientFactors).toEqual(["activated_developers"]);
    expect(result.factors.activated_developers.insufficientData).toBe(true);
    expect(result.explanation).toContain("Insufficient data");
  });

  it("returns zero with zero coverage when no factor has evidence", () => {
    const factors = fullFactors(80).map((factor) => ({
      ...factor,
      score: null,
    }));
    const result = computePotentialScore({ factors });
    expect(result.score).toBe(0);
    expect(result.evidenceCoverage).toBe(0);
    expect(result.insufficientFactors).toHaveLength(SCORE_FACTOR_KEYS.length);
  });

  it("respects custom weights", () => {
    const factors = fullFactors(50).map((factor) =>
      factor.key === "activated_developers"
        ? { ...factor, score: 100 }
        : factor,
    );
    const result = computePotentialScore({
      factors,
      weights: {
        event_consistency: 0,
        attendance_conversion: 0,
        activated_developers: 100,
        project_submission_rate: 0,
        community_growth: 0,
        repeat_participants: 0,
        referral_network_growth: 0,
      },
    });
    expect(result.score).toBe(100);
  });
});

describe("rising potential", () => {
  it("reports improvement separately from absolute score", () => {
    expect(computeRisingPotential(70, 55)).toEqual({ delta: 15, rising: true });
    expect(computeRisingPotential(55, 70)).toEqual({
      delta: -15,
      rising: false,
    });
    expect(computeRisingPotential(55, null)).toEqual({
      delta: null,
      rising: false,
    });
  });
});
