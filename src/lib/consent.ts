export const AMBASSADOR_ONBOARDING_CONSENT_TYPE = "ambassador_onboarding";
export const AMBASSADOR_ONBOARDING_POLICY_VERSION = "2026-12-25";

export const AMBASSADOR_PRIVACY_NOTICE =
  "We store your name, email, city, college and programme activity to manage the ambassador programme. You can ask your programme manager to correct or delete this data.";

/** Consent must be an explicit boolean true, never a truthy string. */
export function isOnboardingConsentAccepted(value: unknown): boolean {
  return value === true;
}
