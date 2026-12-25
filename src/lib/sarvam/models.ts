/**
 * Sarvam model registry. Pure data so both server code and the Settings
 * model picker can import it. Model IDs come from the official Sarvam
 * models page; always set `model` explicitly because defaults can change.
 */
export const SARVAM_API_BASE_URL = "https://api.sarvam.ai";
export const MANAGED_AGENTS_BASE_URL = "https://chat.sarvamclaw.sarvam.ai";
export const COWORK_DASHBOARD_URL = "https://indus.sarvam.ai/indus";

export const DEFAULT_CHAT_MODEL_ID = "sarvam-105b";
export const DEFAULT_FALLBACK_CHAT_MODEL_ID = "glm5.3-flash";
export const DEFAULT_PRISM_MODEL_ID = "sarvam-prism";
export const DEFAULT_DICTATE_MODEL_ID = "dictate-v1-2026-11-05";
export const DEFAULT_STT_MODEL_ID = "saaras:v4";
export const DEFAULT_TTS_MODEL_ID = "bulbul:v4-flash";
export const DEFAULT_TRANSLATE_MODEL_ID = "mayura:v1";
export const DEFAULT_DOCUMENT_MODEL_ID = "sarvam-vision-v1";
export const DEFAULT_EMBEDDING_MODEL_ID = "embeddinggemma-2";

export type SarvamModelFamily =
  | "chat"
  | "decision"
  | "embedding"
  | "speech_to_text"
  | "text_to_speech"
  | "translation"
  | "document"
  | "dictate";

export type SarvamModelAccess = "serverless" | "provisioned";

export type SarvamModel = {
  id: string;
  label: string;
  family: SarvamModelFamily;
  api: string;
  contextWindow: string;
  access: SarvamModelAccess;
  envVar?: string;
  notes: string;
  chatSelectable?: boolean;
};

export const SARVAM_MODELS: SarvamModel[] = [
  {
    id: "sarvam-105b",
    label: "Sarvam 105B",
    family: "chat",
    api: "POST /v2/chat/completions",
    contextWindow: "128K",
    access: "serverless",
    envVar: "SARVAM_MODEL_105B",
    notes: "Primary DevRel Copilot and event report review summary.",
    chatSelectable: true,
  },
  {
    id: "sarvam-105b-conversations",
    label: "Sarvam 105B Conversations",
    family: "chat",
    api: "POST /v2/chat/completions",
    contextWindow: "32K",
    access: "serverless",
    envVar: "SARVAM_MODEL_105B_CONVERSATIONS",
    notes: "Real-time dialogue and voice agents. No reasoning.",
    chatSelectable: true,
  },
  {
    id: "sarvam-prism",
    label: "Sarvam Prism",
    family: "decision",
    api: "POST /v2/systemone",
    contextWindow: "32,768 per question",
    access: "serverless",
    envVar: "SARVAM_PRISM_MODEL",
    notes: "Needs-attention flags and structured review with calibrated probabilities.",
  },
  {
    id: "glm5.3",
    label: "GLM-5.3",
    family: "chat",
    api: "POST /v2/chat/completions",
    contextWindow: "1M",
    access: "serverless",
    notes: "Strong reasoning fallback.",
    chatSelectable: true,
  },
  {
    id: "glm5.3-flash",
    label: "GLM-5.3 Flash",
    family: "chat",
    api: "POST /v2/chat/completions",
    contextWindow: "1M",
    access: "serverless",
    envVar: "SARVAM_TOKEN_FACTORY_MODEL",
    notes: "Low-cost fallback and quick summaries.",
    chatSelectable: true,
  },
  {
    id: "gemma4",
    label: "Gemma 4 31B",
    family: "chat",
    api: "POST /v2/chat/completions",
    contextWindow: "256K",
    access: "serverless",
    notes: "Fast answers, image input, reasoning off by default.",
    chatSelectable: true,
  },
  {
    id: "deepseekv4.1-flash-1017",
    label: "DeepSeek V4.1 Flash 1017",
    family: "chat",
    api: "POST /v2/chat/completions",
    contextWindow: "1M",
    access: "serverless",
    envVar: "SARVAM_TOKEN_FACTORY_FALLBACK_MODEL",
    notes: "Fallback for report drafting.",
    chatSelectable: true,
  },
  {
    id: "deepseekv4.1-flash-1214",
    label: "DeepSeek V4.1 Flash 1214",
    family: "chat",
    api: "POST /v2/chat/completions",
    contextWindow: "1M",
    access: "serverless",
    notes: "Alternative fallback.",
    chatSelectable: true,
  },
  {
    id: "deepseekv4-pro",
    label: "DeepSeek V4 Pro",
    family: "chat",
    api: "POST /v2/chat/completions",
    contextWindow: "1M",
    access: "provisioned",
    notes: "Needs Provisioned Throughput access.",
    chatSelectable: true,
  },
  {
    id: "kimi-k3.1-pro",
    label: "Kimi K3.1 Pro",
    family: "chat",
    api: "POST /v2/chat/completions",
    contextWindow: "1M",
    access: "provisioned",
    notes: "Needs Provisioned Throughput access.",
    chatSelectable: true,
  },
  {
    id: "qwen38-27b",
    label: "Qwen 3.8 27B",
    family: "chat",
    api: "POST /v2/chat/completions",
    contextWindow: "256K",
    access: "serverless",
    notes: "Optional comparison model.",
    chatSelectable: true,
  },
  {
    id: "clef",
    label: "Clef",
    family: "decision",
    api: "POST /v2/systemone",
    contextWindow: "64K",
    access: "serverless",
    notes: "Decision model that also reads images.",
  },
  {
    id: "embeddinggemma-2",
    label: "EmbeddingGemma 2",
    family: "embedding",
    api: "POST /v2/embeddings",
    contextWindow: "8K",
    access: "serverless",
    envVar: "SARVAM_EMBEDDING_MODEL",
    notes: "Semantic search over reports and notes.",
  },
  {
    id: "saaras:v4",
    label: "Saaras v4",
    family: "speech_to_text",
    api: "POST /v2/speech-to-text",
    contextWindow: "23 languages",
    access: "serverless",
    envVar: "SARVAM_STT_MODEL",
    notes: "Ask the Copilot by voice. Modes: transcribe, translate, verbatim, translit, codemix.",
  },
  {
    id: "saaras:v3",
    label: "Saaras v3",
    family: "speech_to_text",
    api: "POST /v2/speech-to-text",
    contextWindow: "23 languages",
    access: "serverless",
    notes: "Legacy speech to text.",
  },
  {
    id: "saaras:v3-realtime",
    label: "Saaras v3 Realtime",
    family: "speech_to_text",
    api: "Realtime speech to text",
    contextWindow: "23 languages",
    access: "serverless",
    notes: "Legacy realtime speech to text.",
  },
  {
    id: "bulbul:v4-flash",
    label: "Bulbul v4 Flash",
    family: "text_to_speech",
    api: "POST /v2/text-to-speech",
    contextWindow: "11 languages",
    access: "serverless",
    envVar: "SARVAM_TTS_MODEL",
    notes: "Play the weekly summary. 200+ persona voices.",
  },
  {
    id: "bulbul:v3",
    label: "Bulbul v3",
    family: "text_to_speech",
    api: "POST /v2/text-to-speech",
    contextWindow: "11 languages",
    access: "serverless",
    notes: "Default text to speech.",
  },
  {
    id: "mayura:v1",
    label: "Mayura",
    family: "translation",
    api: "POST /v2/translate",
    contextWindow: "11 languages",
    access: "serverless",
    envVar: "SARVAM_TRANSLATE_MODEL",
    notes: "Short and medium report translation, all modes, auto source.",
  },
  {
    id: "sarvam-translate:v1",
    label: "Sarvam-Translate",
    family: "translation",
    api: "POST /v2/translate",
    contextWindow: "23 languages",
    access: "serverless",
    envVar: "SARVAM_TRANSLATE_LONG_MODEL",
    notes: "Long report translation, formal mode.",
  },
  {
    id: "sarvam-vision-v1",
    label: "Sarvam Vision",
    family: "document",
    api: "Document AI Parse and Extract",
    contextWindow: "23 languages",
    access: "serverless",
    envVar: "SARVAM_DOCUMENT_MODEL",
    notes: "Import attendance sheets and event PDFs.",
  },
  {
    id: "dictate-v1-2026-11-05",
    label: "Dictate (2026-11-05)",
    family: "dictate",
    api: "POST /v2/dictate",
    contextWindow: "30s clip, 1h job",
    access: "serverless",
    envVar: "SARVAM_DICTATE_MODEL",
    notes: "Voice notes on campaigns and event reports.",
  },
  {
    id: "dictate-v1-2026-11-04",
    label: "Dictate (2026-11-04)",
    family: "dictate",
    api: "POST /v2/dictate",
    contextWindow: "30s clip, 1h job",
    access: "serverless",
    notes: "Previous dated snapshot.",
  },
];

export function getSarvamModel(id: string): SarvamModel | null {
  return SARVAM_MODELS.find((model) => model.id === id) ?? null;
}

export function getChatModels(): SarvamModel[] {
  return SARVAM_MODELS.filter(
    (model) => model.family === "chat" && model.chatSelectable,
  );
}

export function isChatModelId(id: string): boolean {
  return getChatModels().some((model) => model.id === id);
}

export const SARVAM_TASK_ROUTING = {
  copilot: {
    primary: DEFAULT_CHAT_MODEL_ID,
    fallback: DEFAULT_FALLBACK_CHAT_MODEL_ID,
  },
  event_review_flags: { primary: DEFAULT_PRISM_MODEL_ID },
  event_review_summary: {
    primary: DEFAULT_CHAT_MODEL_ID,
    fallback: DEFAULT_FALLBACK_CHAT_MODEL_ID,
  },
  voice_input: { primary: "saaras:v4" },
  voice_notes: { primary: DEFAULT_DICTATE_MODEL_ID },
  weekly_summary_audio: { primary: "bulbul:v4-flash" },
  short_translation: { primary: "mayura:v1", fallback: "sarvam-translate:v1" },
  long_translation: { primary: "sarvam-translate:v1", fallback: "mayura:v1" },
  document_import: { primary: "sarvam-vision-v1" },
  semantic_search: { primary: "embeddinggemma-2" },
  image_decisions: { primary: "clef" },
} as const;
