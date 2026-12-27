/**
 * Cache key builders and TTLs for shared reads. Keeping the keys in one place
 * makes invalidation explicit and prevents key collisions between features.
 */

export const WORKSPACE_CACHE_TTL_MS = 30_000;
export const SIMULATED_DATA_CACHE_TTL_MS = 60_000;

export function workspaceMembershipsKey(userId: string): string {
  return `workspace:memberships:${userId}`;
}

export function workspaceAmbassadorKey(userId: string): string {
  return `workspace:ambassador:${userId}`;
}

export function simulatedDataKey(organisationId: string): string {
  return `org:simulated:${organisationId}`;
}

export function campaignSummaryKey(organisationId: string): string {
  return `campaigns:summary:${organisationId}`;
}

export function activationDefinitionsKey(organisationId: string): string {
  return `activation:definitions:${organisationId}`;
}
