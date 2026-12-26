import {
  isSarvamConfigured,
  sarvamChatCompletion,
  type SarvamChatMessage,
} from "./client";
import {
  DEFAULT_CHAT_MODEL_ID,
  DEFAULT_FALLBACK_CHAT_MODEL_ID,
  SARVAM_TASK_ROUTING,
} from "./models";

export type { SarvamChatMessage };

export type SarvamChatTask = "copilot" | "event_review_summary";

export type SarvamChatResult = {
  content: string;
  modelId: string;
  liveModelCall: boolean;
  /** True when the primary model failed and the fallback model answered. */
  usedFallback: boolean;
};

/**
 * Runs a chat completion through the task's primary model with a Token
 * Factory fallback. Task routing comes from SARVAM_TASK_ROUTING so the
 * Copilot and event report review agent share one adapter. When Sarvam is
 * not configured or every model call fails, it returns an empty result with
 * `liveModelCall: false` so callers can show a clearly labelled
 * deterministic fallback instead of pretending a live call ran.
 */
export async function runSarvamChat(input: {
  messages: SarvamChatMessage[];
  task?: SarvamChatTask;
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
      usedFallback: false,
    };
  }

  const routing = SARVAM_TASK_ROUTING[input.task ?? "copilot"];
  const primaryModel =
    input.primaryModel ??
    process.env.SARVAM_MODEL_105B ??
    routing.primary ??
    DEFAULT_CHAT_MODEL_ID;
  const fallbackModel =
    input.fallbackModel ??
    process.env.SARVAM_TOKEN_FACTORY_MODEL ??
    routing.fallback ??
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
      usedFallback: false,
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
        usedFallback: true,
      };
    } catch {
      return {
        content: "",
        modelId: "deterministic-fallback",
        liveModelCall: false,
        usedFallback: false,
      };
    }
  }
}
