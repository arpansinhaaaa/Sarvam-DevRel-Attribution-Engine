import ContentStudioPanel from "@/components/content-studio-panel";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function ContentStudioPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Content Studio" />;
  }

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Content Studio"
        description={`${membership.organisationName} · Draft blog posts, social posts, newsletters, event recaps, release notes and video scripts with Sarvam 105B, then translate them with Mayura or Sarvam Translate.`}
      />

      <SectionCard
        title="Draft content"
        description="Write a short brief. The draft is AI-generated and labelled; a person reviews before publishing."
      >
        <ContentStudioPanel organisationId={membership.organisationId} />
      </SectionCard>

      <SectionCard
        title="How Content Studio stays honest"
        description="The draft is a starting point, not a published fact."
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
          <li>
            The model is told to leave placeholders instead of inventing
            numbers, names or quotes.
          </li>
          <li>Every draft shows the model and whether it was translated.</li>
          <li>
            When Sarvam is not configured, the draft is a clearly labelled
            deterministic outline.
          </li>
          <li>A person must review and edit before publishing.</li>
        </ul>
      </SectionCard>
    </div>
  );
}
