import TranslatePanel from "@/components/translate-panel";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function TranslatePage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Translate" />;
  }

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Translate"
        description={`${membership.organisationName} · Translate text between English and 23 Indian languages with Mayura and Sarvam Translate.`}
      />

      <SectionCard
        title="Translate text"
        description="Mayura handles short and medium text. Sarvam Translate handles long-form text. The model is chosen from the text length unless you pick one."
      >
        <TranslatePanel />
      </SectionCard>

      <SectionCard
        title="How translation works"
        description="Sarvam translation models run on the server."
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
          <li>Mayura covers 11 languages for short and medium text.</li>
          <li>Sarvam Translate covers 23 languages for long-form text.</li>
          <li>Use the Play button to hear the translation with Bulbul.</li>
          <li>
            Text is sent to Sarvam only for the translation request and is not
            stored by this app.
          </li>
        </ul>
      </SectionCard>
    </div>
  );
}
