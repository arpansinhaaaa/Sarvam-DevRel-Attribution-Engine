export const AMBASSADOR_ONBOARDING_CONSENT_TYPE = "ambassador_onboarding";
export const AMBASSADOR_ONBOARDING_POLICY_VERSION = "2026-12-25";

export const AMBASSADOR_PRIVACY_NOTICE =
  "We store your name, email, city, college and programme activity to manage the ambassador programme. You can ask your programme manager to correct or delete this data.";

/** Consent must be an explicit boolean true, never a truthy string. */
export function isOnboardingConsentAccepted(value: unknown): boolean {
  return value === true;
}

/** Masks an email for display: "asha@example.com" becomes "a***@example.com". */
export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const at = trimmed.indexOf("@");
  if (at <= 0 || at === trimmed.length - 1) return "hidden";
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  const visible = local.slice(0, 1);
  const stars = "*".repeat(Math.max(2, Math.min(local.length - 1, 4)));
  return `${visible}${stars}@${domain}`;
}
