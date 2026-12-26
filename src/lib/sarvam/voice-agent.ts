import { runChatAgent, type ChatTurn } from "./chat-agent";

export type VoiceAgentResult = {
  reply: string;
  modelId: string;
  liveModelCall: boolean;
  usedFallback: boolean;
  language: string;
  languageLabel: string;
  translated: boolean;
  caveats: string[];
};

/**
 * One turn of the Voice Agents loop: the transcript from Saaras goes to
 * Sarvam 105B with a short spoken-answer instruction, then the reply is
 * translated to the chosen language so Bulbul can read it aloud.
 */
export async function runVoiceAgentTurn(input: {
  transcript: string;
  language?: string;
  history?: ChatTurn[];
  organisationName?: string;
  organisationSnapshot?: string;
  primaryModel?: string;
  fallbackModel?: string;
}): Promise<VoiceAgentResult> {
  const result = await runChatAgent({
    message: input.transcript,
    history: input.history,
    language: input.language,
    mode: "voice",
    organisationName: input.organisationName,
    organisationSnapshot: input.organisationSnapshot,
    primaryModel: input.primaryModel,
    fallbackModel: input.fallbackModel,
  });

  return {
    reply: result.reply,
    modelId: result.modelId,
    liveModelCall: result.liveModelCall,
    usedFallback: result.usedFallback,
    language: result.language,
    languageLabel: result.languageLabel,
    translated: result.translated,
    caveats: result.caveats,
  };
}
