export type SeedOrganisation = {
  id: string;
  slug: string;
  name: string;
};

export type SqlExecutor = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<Record<string, unknown>[]>;

export type AmbassadorSeedSummary = {
  inserted: number;
  totals: Record<string, number>;
};

export type ProgrammeSeedSummary = {
  campaigns: number;
  participantsInserted: number;
  eventsInserted: number;
  submissionsInserted: number;
  reposInserted: number;
  referralsInserted: number;
};

export function seedDemoAmbassadors(
  sql: SqlExecutor,
  org: SeedOrganisation,
): Promise<AmbassadorSeedSummary>;

export function seedDemoProgramme(
  sql: SqlExecutor,
  org: SeedOrganisation,
): Promise<ProgrammeSeedSummary>;

export function seedDemoWorkspace(
  sql: SqlExecutor,
  org: SeedOrganisation,
): Promise<{
  ambassadors: AmbassadorSeedSummary;
  programme: ProgrammeSeedSummary;
}>;
