import { describe, expect, it } from "vitest";
import {
  AMBASSADOR_ONBOARDING_CONSENT_TYPE,
  AMBASSADOR_ONBOARDING_POLICY_VERSION,
  AMBASSADOR_PRIVACY_NOTICE,
  isOnboardingConsentAccepted,
  maskEmail,
} from "../../src/lib/consent";

describe("ambassador onboarding consent", () => {
  it("accepts only an explicit boolean true", () => {
    expect(isOnboardingConsentAccepted(true)).toBe(true);
    expect(isOnboardingConsentAccepted(false)).toBe(false);
    expect(isOnboardingConsentAccepted("true")).toBe(false);
    expect(isOnboardingConsentAccepted(1)).toBe(false);
    expect(isOnboardingConsentAccepted(undefined)).toBe(false);
  });

  it("has a stable consent type, policy version and privacy notice", () => {
    expect(AMBASSADOR_ONBOARDING_CONSENT_TYPE).toBe("ambassador_onboarding");
    expect(AMBASSADOR_ONBOARDING_POLICY_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(AMBASSADOR_PRIVACY_NOTICE).toContain("name, email");
    expect(AMBASSADOR_PRIVACY_NOTICE).toContain("ambassador programme");
  });

  it("masks emails for display", () => {
    expect(maskEmail("asha@example.com")).toBe("a***@example.com");
    expect(maskEmail("a@example.com")).toBe("a**@example.com");
    expect(maskEmail("not-an-email")).toBe("hidden");
    expect(maskEmail("@example.com")).toBe("hidden");
  });
});
