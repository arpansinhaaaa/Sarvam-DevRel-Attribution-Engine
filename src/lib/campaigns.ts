export const CAMPAIGN_TYPES = [
  { value: "product_launch", label: "Product / API launch" },
  { value: "ambassador_recruitment", label: "Ambassador recruitment" },
  { value: "campus_tour", label: "Campus tour" },
  { value: "workshop_series", label: "Workshop series" },
  { value: "hackathon", label: "Hackathon" },
  { value: "documentation_initiative", label: "Documentation / tutorial initiative" },
  { value: "developer_challenge", label: "Developer challenge" },
  { value: "community_growth", label: "Community growth initiative" },
  { value: "other", label: "Other DevRel programme" },
] as const;

export const CAMPAIGN_TYPE_VALUES = CAMPAIGN_TYPES.map((type) => type.value);

export function campaignTypeLabel(value: string): string {
  const match = CAMPAIGN_TYPES.find((type) => type.value === value);
  return match ? match.label : value.replaceAll("_", " ");
}

export const CAMPAIGN_STATUSES = [
  "draft",
  "active",
  "paused",
  "completed",
  "archived",
] as const;

export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const ATTRIBUTION_MODELS = ["first_touch", "last_touch"] as const;
export type AttributionModel = (typeof ATTRIBUTION_MODELS)[number];

export function attributionModelLabel(model: AttributionModel): string {
  return model === "first_touch" ? "First-touch" : "Last-touch";
}

/**
 * Tracking redirects must stay on this site or an explicitly allowed
 * relative path. This blocks open-redirect abuse.
 */
export function isSafeRedirectPath(path: string): boolean {
  if (!path.startsWith("/")) return false;
  if (path.startsWith("//")) return false;
  if (path.includes("\\")) return false;
  // Reject control characters.
  for (let i = 0; i < path.length; i += 1) {
    const code = path.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return false;
  }
  return true;
}

export function buildTrackingUrl(appUrl: string, sourceSlug: string): string {
  return `${appUrl.replace(/\/$/, "")}/r/${sourceSlug}`;
}

export function buildRegistrationDestination(input: {
  campaignId: string;
  sourceSlug: string;
}): string {
  return `/register?campaign=${encodeURIComponent(input.campaignId)}&source=${encodeURIComponent(input.sourceSlug)}`;
}
