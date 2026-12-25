import { describe, expect, it } from "vitest";
import {
  buildReviewQuestions,
  buildReviewState,
  buildReviewSummaryPrompt,
  mapDecisionFlags,
  type EventReviewLiveInput,
} from "../../src/lib/sarvam/review";
import {
  DEFAULT_CHAT_MODEL_ID,
  DEFAULT_DICTATE_MODEL_ID,
  DEFAULT_FALLBACK_CHAT_MODEL_ID,
  DEFAULT_PRISM_MODEL_ID,
  SARVAM_TASK_ROUTING,
  getChatModels,
  getSarvamModel,
  isChatModelId,
} from "../../src/lib/sarvam/models";

function baseReviewInput(
  overrides: Partial<EventReviewLiveInput> = {},
): EventReviewLiveInput {
  return {
    organisationId: "00000000-0000-0000-0000-000000000001",
    evidence: {
      agendaUrl: "https://example.com/agenda",
      attendanceExportUrl: "https://example.com/attendance.csv",
      photosUrls: ["https://example.com/photo.jpg"],
      projectLinks: ["https://github.com/example/project"],
    },
    reportText:
      "The workshop covered Sarvam APIs and every team shipped a working demo.",
    lessonsLearned: "More time for the voice agent lab would help.",
    claimed: {
      attendanceCount: 40,
      newDevelopersCount: 30,
      activatedDevelopersCount: 12,
      projectSubmissionsCount: 8,
      verifiedProjectsCount: 5,
    },
    tracked: {
      registrations: 50,
      attendance: 40,
      verifiedApiActivations: 12,
      projectSubmissions: 8,
      verifiedProjects: 5,
    },
    ...overrides,
  };
}

describe("Sarvam model registry", () => {
  it("lists only chat models in the Settings picker", () => {
    const chatModels = getChatModels();
    const ids = chatModels.map((model) => model.id);
    expect(ids).toContain(DEFAULT_CHAT_MODEL_ID);
    expect(ids).toContain(DEFAULT_FALLBACK_CHAT_MODEL_ID);
    expect(ids).not.toContain(DEFAULT_PRISM_MODEL_ID);
    expect(ids).not.toContain("saaras:v4");
    expect(ids).not.toContain(DEFAULT_DICTATE_MODEL_ID);
  });

  it("validates chat model IDs", () => {
    expect(isChatModelId(DEFAULT_CHAT_MODEL_ID)).toBe(true);
    expect(isChatModelId("not-a-model")).toBe(false);
    expect(isChatModelId(DEFAULT_PRISM_MODEL_ID)).toBe(false);
  });

  it("routes each task to a known model", () => {
    expect(SARVAM_TASK_ROUTING.copilot.primary).toBe(DEFAULT_CHAT_MODEL_ID);
    expect(SARVAM_TASK_ROUTING.event_review_flags.primary).toBe(
      DEFAULT_PRISM_MODEL_ID,
    );
    expect(SARVAM_TASK_ROUTING.voice_notes.primary).toBe(
      DEFAULT_DICTATE_MODEL_ID,
    );
    for (const route of Object.values(SARVAM_TASK_ROUTING)) {
      for (const modelId of Object.values(route)) {
        expect(getSarvamModel(modelId)).not.toBeNull();
      }
    }
  });
});

describe("Sarvam Prism review flags", () => {
  it("asks Prism for follow-up, evidence, consistency and recommendation", () => {
    const questions = buildReviewQuestions();
    expect(Object.keys(questions).sort()).toEqual([
      "evidence_complete",
      "needs_follow_up",
      "numbers_consistent",
      "recommendation",
    ]);
    expect(questions.needs_follow_up.type).toBe("noul");
    expect(questions.recommendation.type).toBe("choice");
  });

  it("maps Prism answers into readable flags with probabilities", () => {
    const flags = mapDecisionFlags({
      needs_follow_up: { type: "noul", noul: 0.82 },
      evidence_complete: { type: "noul", noul: 0.91 },
      numbers_consistent: { type: "noul", noul: 0.12 },
      recommendation: {
        type: "choice",
        choice: "request_changes",
        confidence: 0.77,
        probabilities: { request_changes: 0.77, approve: 0.23 },
      },
    });
    expect(flags).toHaveLength(4);
    expect(flags[0]).toEqual({
      question: "Does this report need follow-up?",
      answer: "yes",
      probability: 0.82,
    });
    expect(flags[2]).toEqual({
      question: "Are the claimed numbers consistent?",
      answer: "no",
      probability: 0.12,
    });
    expect(flags[3]).toEqual({
      question: "Suggested recommendation",
      answer: "request changes",
      probability: 0.77,
    });
  });

  it("sends only aggregate review state to the model", () => {
    const state = buildReviewState(baseReviewInput());
    const serialized = JSON.stringify(state);
    expect(serialized).not.toContain("@");
    expect(serialized).not.toContain("email");
    expect(state).toHaveProperty("rubric");
    expect(state).toHaveProperty("crossChecks");
    expect(state).toHaveProperty("claimed");
    expect(state).toHaveProperty("tracked");
  });

  it("grounds the summary prompt in the deterministic draft and flags", () => {
    const prompt = buildReviewSummaryPrompt({
      state: buildReviewState(baseReviewInput()),
      flags: [
        {
          question: "Does this report need follow-up?",
          answer: "no",
          probability: 0.1,
        },
      ],
      deterministicSummary: "All rubric evidence items are present.",
    });
    expect(prompt).toContain("All rubric evidence items are present.");
    expect(prompt).toContain("Does this report need follow-up?");
    expect(prompt).toContain("Do not approve or reject.");
  });
});
