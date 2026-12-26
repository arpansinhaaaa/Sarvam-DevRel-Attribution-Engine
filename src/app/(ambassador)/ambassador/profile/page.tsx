import { PageHeader, SectionCard } from "@/components/ui";
import AmbassadorProfileForm from "@/components/ambassador-profile-form";
import { getAmbassadorProfile } from "@/db/services/ambassadors";
import {
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import { getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function AmbassadorProfilePage() {
  const context = await getWorkspaceContextCached();
  if (!context || !context.ambassador) {
    return null;
  }
  const ambassador = context.ambassador;
  const [profile, states, cities, colleges] = await Promise.all([
    getAmbassadorProfile({
      ambassadorId: ambassador.id,
      organisationId: ambassador.organisationId,
    }),
    listStates(),
    listCities(),
    listColleges(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Your profile"
        description="Keep your details up to date so programme managers can attribute events and outcomes correctly."
      />
      <SectionCard
        title="Profile details"
        description="Location comes only from what you provide here. Email is managed by your account and is never edited on this form."
      >
        <AmbassadorProfileForm
          initial={{
            displayName: profile.displayName,
            stateId: profile.stateId,
            cityId: profile.cityId,
            collegeId: profile.collegeId,
            affiliation: profile.affiliation,
            publicProfileUrl: profile.publicProfileUrl,
          }}
          states={states.map((state) => ({ id: state.id, name: state.name }))}
          cities={cities.map((city) => ({
            id: city.id,
            name: city.name,
            stateId: city.stateId,
          }))}
          colleges={colleges.map((college) => ({
            id: college.id,
            name: college.name,
            stateId: college.stateId,
            cityId: college.cityId,
          }))}
        />
      </SectionCard>
    </div>
  );
}
