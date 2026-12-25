import { describe, expect, it } from "vitest";
import {
  buildCopilotCaveats,
  buildCopilotEvidence,
  buildCopilotPrompt,
  buildDeterministicCopilotAnswer,
  classifyCopilotQuestion,
  type CopilotContext,
} from "../../src/lib/sarvam/copilot";

function baseContext(
  overrides: Partial<CopilotContext> = {},
): CopilotContext {
  return {
    organisationName: "Mobrio Studio",
    periodLabel: "All time",
    telemetryConnected: true,
    totals: {
      totalAmbassadors: 20,
      activeAmbassadors: 16,
      events: 4,
      uniqueRegistrations: 100,
      attendance: 80,
      attendanceConversionPercent: 80,
      verifiedApiActivations: 12,
      projectSubmissions: 5,
      verifiedProjects: 3,
      repeatParticipants: 7,
    },
    topAmbassadors: [
      {
        displayName: "Asha Rao",
        score: 82.5,
        evidenceCoverage: 100,
        events: 2,
        registrations: 60,
        attendance: 50,
        verifiedApiActivations: 8,
      },
    ],
    campaigns: [
      {
        name: "Winter Workshop Series",
        status: "active",
        registrations: 40,
        attendance: 30,
        verifiedApiActivations: 12,
        projectSubmissions: 5,
        verifiedProjects: 3,
      },
    ],
    attribution: {
      firstTouch: { attributed: 10, unattributed: 2 },
      lastTouch: { attributed: 9, unattributed: 3 },
      topSources: [{ label: "Campus newsletter", total: 6 }],
    },
    retention: {
      connected: true,
      cohorts: [
        {
          windowDays: 30,
          cohortSize: 10,
          retained: 6,
          retentionRatePercent: 60,
          incomplete: 2,
        },
      ],
    },
    geography: {
      topStates: [
        {
          stateName: "Karnataka",
          events: 2,
          registrations: 50,
          verifiedActivations: 8,
        },
      ],
    },
    ...overrides,
  };
}

describe("Copilot intent routing", () => {
  it("maps example questions to allow-listed intents", () => {
    expect(
      classifyCopilotQuestion("Which ambassador should we feature this month?"),
    ).toBe("top_ambassadors");
    expect(
      classifyCopilotQuestion(
        "Which source produced the most activated developers?",
      ),
    ).toBe("top_sources");
    expect(
      classifyCopilotQuestion("Where did this campaign lose people?"),
    ).toBe("campaign_funnel");
    expect(classifyCopilotQuestion("How is retention looking?")).toBe(
      "retention",
    );
    expect(
      classifyCopilotQuestion("Which states are producing the most activity?"),
    ).toBe("geography");
    expect(
      classifyCopilotQuestion("Give me an overview of the programme"),
    ).toBe("overview");
  });

  it("returns unsupported for unrelated questions", () => {
    expect(classifyCopilotQuestion("Write me a poem about clouds")).toBe(
      "unsupported",
    );
    expect(classifyCopilotQuestion("   ")).toBe("unsupported");
  });
});

describe("Copilot evidence and caveats", () => {
  it("builds intent-specific evidence with provenance", () => {
    const evidence = buildCopilotEvidence("top_sources", baseContext());
    expect(evidence[0]).toEqual({
      key: "top_source_1",
      label: "Top source 1",
      value: "Campus newsletter · 6 attributed conversions",
      provenance: "derived",
    });
    expect(evidence.some((item) => item.key === "unattributed_first_touch")).toBe(
      true,
    );
  });

  it("marks missing telemetry as not connected, never zero", () => {
    const context = baseContext({
      telemetryConnected: false,
      totals: {
        ...baseContext().totals,
        verifiedApiActivations: null,
      },
      retention: { connected: false, cohorts: [] },
    });
    const evidence = buildCopilotEvidence("overview", context);
    const activations = evidence.find(
      (item) => item.key === "verified_api_activations",
    );
    expect(activations?.value).toBe("not connected");
    expect(activations?.provenance).toBe("not_connected");
    const caveats = buildCopilotCaveats(context);
    expect(
      caveats.some((caveat) => caveat.includes("not connected")),
    ).toBe(true);
  });

  it("always notes that simulated demo events are excluded", () => {
    const caveats = buildCopilotCaveats(baseContext());
    expect(
      caveats.some((caveat) => caveat.includes("Simulated demo events")),
    ).toBe(true);
  });
});

describe("Copilot deterministic answers", () => {
  it("answers top ambassadors from the supplied aggregates", () => {
    const answer = buildDeterministicCopilotAnswer({
      intent: "top_ambassadors",
      context: baseContext(),
    });
    expect(answer).toContain("Asha Rao");
    expect(answer).toContain("score 82.5");
  });

  it("answers campaign funnel questions with conversion rates", () => {
    const answer = buildDeterministicCopilotAnswer({
      intent: "campaign_funnel",
      context: baseContext(),
    });
    expect(answer).toContain("Winter Workshop Series");
    expect(answer).toContain("40 registrations");
    expect(answer).toContain("75%");
  });

  it("states insufficient data honestly when there is none", () => {
    const answer = buildDeterministicCopilotAnswer({
      intent: "top_ambassadors",
      context: baseContext({ topAmbassadors: [] }),
    });
    expect(answer).toContain("not enough data");
  });

  it("explains retention is not connected instead of showing zero", () => {
    const answer = buildDeterministicCopilotAnswer({
      intent: "retention",
      context: baseContext({
        retention: { connected: false, cohorts: [] },
      }),
    });
    expect(answer).toContain("not connected");
    expect(answer).not.toContain("0%");
  });
});

describe("Copilot prompt grounding", () => {
  it("includes the question, aggregates, evidence and caveats", () => {
    const context = baseContext();
    const evidence = buildCopilotEvidence("overview", context);
    const caveats = buildCopilotCaveats(context);
    const prompt = buildCopilotPrompt({
      question: "Give me an overview",
      context,
      evidence,
      caveats,
    });
    expect(prompt).toContain("Give me an overview");
    expect(prompt).toContain("Mobrio Studio");
    expect(prompt).toContain("Never invent numbers");
    expect(prompt).toContain("Simulated demo events");
  });
});
