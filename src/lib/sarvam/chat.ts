import {
  isSarvamConfigured,
  sarvamChatCompletion,
  type SarvamChatMessage,
} from "./client";
import {
  DEFAULT_CHAT_MODEL_ID,
  DEFAULT_FALLBACK_CHAT_MODEL_ID,
} from "./models";

export type { SarvamChatMessage };

export type SarvamChatResult = {
  content: string;
  modelId: string;
  liveModelCall: boolean;
};

/**
 * Runs a chat completion through Sarvam 105B with a Token Factory fallback.
 * When Sarvam is not configured or every model call fails, it returns an
 * empty result with `liveModelCall: false` so callers can show a clearly
 * labelled deterministic fallback instead of pretending a live call ran.
 */
export async function runSarvamChat(input: {
  messages: SarvamChatMessage[];
  primaryModel?: string;
  fallbackModel?: string;
  maxTokens?: number;
  temperature?: number;
}): Promise<SarvamChatResult> {
  if (!isSarvamConfigured()) {
    return {
      content: "",
      modelId: "deterministic-fallback",
      liveModelCall: false,
    };
  }

  const primaryModel =
    input.primaryModel ??
    process.env.SARVAM_MODEL_105B ??
    DEFAULT_CHAT_MODEL_ID;
  const fallbackModel =
    input.fallbackModel ??
    process.env.SARVAM_TOKEN_FACTORY_MODEL ??
    DEFAULT_FALLBACK_CHAT_MODEL_ID;

  try {
    const chat = await sarvamChatCompletion({
      model: primaryModel,
      messages: input.messages,
      maxTokens: input.maxTokens,
      temperature: input.temperature,
    });
    return {
      content: chat.content,
      modelId: chat.model,
      liveModelCall: true,
    };
  } catch {
    try {
      const chat = await sarvamChatCompletion({
        model: fallbackModel,
        messages: input.messages,
        maxTokens: input.maxTokens,
        temperature: input.temperature,
      });
      return {
        content: chat.content,
        modelId: chat.model,
        liveModelCall: true,
      };
    } catch {
      return {
        content: "",
        modelId: "deterministic-fallback",
        liveModelCall: false,
      };
    }
  }
}
