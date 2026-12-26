import VoiceAgentPanel from "@/components/voice-agent-panel";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function VoiceAgentPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Voice Agent" />;
  }

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Voice Agent"
        description={`${membership.organisationName} · Talk to the DevRel assistant by voice. Saaras transcribes, Sarvam 105B answers, Mayura or Sarvam Translate localises, and Bulbul reads the reply aloud.`}
      />

      <SectionCard
        title="Talk to the agent"
        description="Record a short message or type one. The reply is spoken back in the language you choose."
      >
        <VoiceAgentPanel organisationId={membership.organisationId} />
      </SectionCard>

      <SectionCard
        title="How the voice loop works"
        description="Four Sarvam products in one turn."
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
          <li>Saaras turns your speech into text.</li>
          <li>Sarvam 105B answers using the organisation snapshot.</li>
          <li>
            Mayura or Sarvam Translate localises the reply when you choose a
            non-English language.
          </li>
          <li>Bulbul reads the reply aloud. Audio is not stored by this app.</li>
        </ul>
      </SectionCard>
    </div>
  );
}
