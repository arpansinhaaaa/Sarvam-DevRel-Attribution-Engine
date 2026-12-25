import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  ambassadors,
  campaigns,
  cities,
  colleges,
  states,
} from "@/db/schema";

export type StateOption = { id: string; code: string; name: string };
export type CityOption = { id: string; stateId: string; name: string };
export type CollegeOption = {
  id: string;
  stateId: string | null;
  cityId: string | null;
  name: string;
};
export type CampaignOption = {
  id: string;
  name: string;
  status: string;
};
export type AmbassadorOption = {
  id: string;
  displayName: string;
  status: string;
};

export async function listStates(): Promise<StateOption[]> {
  const db = getDb();
  return db
    .select({ id: states.id, code: states.code, name: states.name })
    .from(states)
    .orderBy(asc(states.name));
}

export async function listCities(): Promise<CityOption[]> {
  const db = getDb();
  return db
    .select({ id: cities.id, stateId: cities.stateId, name: cities.name })
    .from(cities)
    .orderBy(asc(cities.name));
}

export async function listColleges(): Promise<CollegeOption[]> {
  const db = getDb();
  return db
    .select({
      id: colleges.id,
      stateId: colleges.stateId,
      cityId: colleges.cityId,
      name: colleges.name,
    })
    .from(colleges)
    .orderBy(asc(colleges.name));
}

export async function listCampaignOptions(
  organisationId: string,
): Promise<CampaignOption[]> {
  const db = getDb();
  return db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      status: campaigns.status,
    })
    .from(campaigns)
    .where(eq(campaigns.organisationId, organisationId))
    .orderBy(asc(campaigns.name));
}

export async function listAmbassadorOptions(
  organisationId: string,
): Promise<AmbassadorOption[]> {
  const db = getDb();
  return db
    .select({
      id: ambassadors.id,
      displayName: ambassadors.displayName,
      status: ambassadors.status,
    })
    .from(ambassadors)
    .where(eq(ambassadors.organisationId, organisationId))
    .orderBy(asc(ambassadors.displayName));
}
