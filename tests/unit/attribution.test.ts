import { describe, expect, it } from "vitest";
import {
  attributeConversions,
  isTouchEligible,
  selectTouch,
  type Touchpoint,
} from "../../src/lib/attribution";

const day = 86_400_000;
const base = new Date("2026-12-01T00:00:00.000Z").getTime();
const at = (offsetDays: number) => new Date(base + offsetDays * day);

const firstTouch: Touchpoint = {
  campaignId: "campaign-a",
  campaignSourceId: "source-a",
  occurredAt: at(0),
};
const lastTouch: Touchpoint = {
  campaignId: "campaign-b",
  campaignSourceId: "source-b",
  occurredAt: at(10),
};

describe("attribution window", () => {
  it("accepts touches before conversion inside the window", () => {
    expect(isTouchEligible(firstTouch, at(20), 30)).toBe(true);
    expect(isTouchEligible(firstTouch, at(31), 30)).toBe(false);
  });

  it("rejects touches after conversion", () => {
    expect(isTouchEligible(lastTouch, at(5), 30)).toBe(false);
  });
});

describe("first-touch and last-touch selection", () => {
  it("selects the earliest eligible touch for first-touch", () => {
    const selected = selectTouch({
      touches: [lastTouch, firstTouch],
      model: "first_touch",
      conversionAt: at(20),
      conversionWindowDays: 30,
    });
    expect(selected?.campaignSourceId).toBe("source-a");
  });

  it("selects the latest eligible touch for last-touch", () => {
    const selected = selectTouch({
      touches: [firstTouch, lastTouch],
      model: "last_touch",
      conversionAt: at(20),
      conversionWindowDays: 30,
    });
    expect(selected?.campaignSourceId).toBe("source-b");
  });

  it("returns null when no touch is eligible", () => {
    const selected = selectTouch({
      touches: [firstTouch],
      model: "first_touch",
      conversionAt: at(45),
      conversionWindowDays: 30,
    });
    expect(selected).toBeNull();
  });
});

describe("conversion attribution", () => {
  it("attributes each unique conversion once and preserves unattributed", () => {
    const touchesByParticipant = new Map<string, Touchpoint[]>([
      ["dev-1", [firstTouch, lastTouch]],
    ]);
    const results = attributeConversions({
      touchesByParticipant,
      conversions: [
        {
          participantId: "dev-1",
          conversionEventId: "conv-1",
          occurredAt: at(20),
        },
        {
          participantId: "dev-1",
          conversionEventId: "conv-1",
          occurredAt: at(20),
        },
        {
          participantId: "dev-2",
          conversionEventId: "conv-2",
          occurredAt: at(20),
        },
      ],
      model: "first_touch",
      conversionWindowDays: 30,
    });
    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({
      participantId: "dev-1",
      conversionEventId: "conv-1",
      campaignId: "campaign-a",
      campaignSourceId: "source-a",
      attributed: true,
    });
    expect(results[1]).toMatchObject({
      participantId: "dev-2",
      conversionEventId: "conv-2",
      campaignId: null,
      campaignSourceId: null,
      attributed: false,
    });
  });
});
