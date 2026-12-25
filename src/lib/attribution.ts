import type { AttributionModel } from "@/lib/campaigns";

export type Touchpoint = {
  campaignId: string | null;
  campaignSourceId: string | null;
  occurredAt: Date;
};

export type Conversion = {
  participantId: string;
  conversionEventId: string;
  occurredAt: Date;
};

export type AttributionResult = {
  participantId: string;
  conversionEventId: string;
  campaignId: string | null;
  campaignSourceId: string | null;
  attributed: boolean;
};

/** A touch is eligible when it happened before conversion and inside the window. */
export function isTouchEligible(
  touch: Touchpoint,
  conversionAt: Date,
  conversionWindowDays: number,
): boolean {
  const conversionMs = conversionAt.getTime();
  const touchMs = touch.occurredAt.getTime();
  if (touchMs > conversionMs) return false;
  const windowMs = conversionWindowDays * 86_400_000;
  return touchMs >= conversionMs - windowMs;
}

/**
 * Selects the first or last eligible campaign touch before conversion.
 * Returns null when no eligible touch exists; unattributed outcomes stay
 * unattributed instead of being forced onto a source.
 */
export function selectTouch(input: {
  touches: Touchpoint[];
  model: AttributionModel;
  conversionAt: Date;
  conversionWindowDays: number;
}): Touchpoint | null {
  const eligible = input.touches
    .filter(
      (touch) =>
        touch.campaignId !== null &&
        isTouchEligible(
          touch,
          input.conversionAt,
          input.conversionWindowDays,
        ),
    )
    .sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
  if (eligible.length === 0) return null;
  return input.model === "first_touch"
    ? eligible[0]
    : eligible[eligible.length - 1];
}

/**
 * Attributes each unique conversion once. Duplicate conversion ids for the
 * same participant are ignored so a developer is never counted twice for
 * the same conversion.
 */
export function attributeConversions(input: {
  touchesByParticipant: Map<string, Touchpoint[]>;
  conversions: Conversion[];
  model: AttributionModel;
  conversionWindowDays: number;
}): AttributionResult[] {
  const seen = new Set<string>();
  const results: AttributionResult[] = [];
  for (const conversion of input.conversions) {
    const key = `${conversion.participantId}:${conversion.conversionEventId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const touches =
      input.touchesByParticipant.get(conversion.participantId) ?? [];
    const selected = selectTouch({
      touches,
      model: input.model,
      conversionAt: conversion.occurredAt,
      conversionWindowDays: input.conversionWindowDays,
    });
    results.push({
      participantId: conversion.participantId,
      conversionEventId: conversion.conversionEventId,
      campaignId: selected?.campaignId ?? null,
      campaignSourceId: selected?.campaignSourceId ?? null,
      attributed: selected !== null,
    });
  }
  return results;
}
