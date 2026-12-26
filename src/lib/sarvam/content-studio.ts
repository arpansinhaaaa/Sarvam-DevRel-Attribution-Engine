import { runSarvamChat } from "./chat";
import { languageLabel } from "./languages";
import { translateText } from "./translate";

export type ContentFormat =
  | "blog_post"
  | "social_post"
  | "newsletter"
  | "event_recap"
  | "release_notes"
  | "video_script";

export type ContentTone =
  | "professional"
  | "friendly"
  | "concise"
  | "enthusiastic";

export const CONTENT_FORMATS: Array<{
  id: ContentFormat;
  label: string;
  hint: string;
}> = [
  { id: "blog_post", label: "Blog post", hint: "Title, intro, sections and a closing call to action." },
  { id: "social_post", label: "Social post", hint: "Short post with a hook and hashtags." },
  { id: "newsletter", label: "Newsletter", hint: "Subject line, short intro and three sections." },
  { id: "event_recap", label: "Event recap", hint: "What happened, who joined and what comes next." },
  { id: "release_notes", label: "Release notes", hint: "What changed, why it matters and how to try it." },
  { id: "video_script", label: "Video script", hint: "Scene-by-scene script with narration." },
];

export const CONTENT_TONES: Array<{ id: ContentTone; label: string }> = [
  { id: "professional", label: "Professional" },
  { id: "friendly", label: "Friendly" },
  { id: "concise", label: "Concise" },
  { id: "enthusiastic", label: "Enthusiastic" },
];

export type ContentStudioResult = {
  title: string;
  draft: string;
  format: ContentFormat;
  tone: ContentTone;
  language: string;
  languageLabel: string;
  modelId: string;
  liveModelCall: boolean;
  usedFallback: boolean;
  translated: boolean;
  caveats: string[];
};

function formatInstruction(format: ContentFormat): string {
  switch (format) {
    case "blog_post":
      return "Write a blog post with a clear title, a short introduction, 2-4 sections with headings, and a closing call to action.";
    case "social_post":
      return "Write a short social post with a strong opening line, 2-3 sentences of body and 3-5 relevant hashtags.";
    case "newsletter":
      return "Write a newsletter with a subject line, a short introduction and three short sections.";
    case "event_recap":
      return "Write an event recap covering what happened, who joined, key outcomes and what comes next.";
    case "release_notes":
      return "Write release notes with a title, a short summary, a bullet list of changes and how to try them.";
    case "video_script":
      return "Write a video script with a title, scene headings, narration and on-screen text cues.";
  }
}

function deterministicDraft(input: {
  brief: string;
  format: ContentFormat;
  tone: ContentTone;
}): { title: string; draft: string } {
  const firstLine = input.brief.split(/\n/)[0]?.trim() ?? "Untitled";
  const title = firstLine.length > 80 ? `${firstLine.slice(0, 77)}...` : firstLine;
  const draft = [
    `# ${title}`,
    "",
    `Format: ${input.format.replaceAll("_", " ")}`,
    `Tone: ${input.tone}`,
    "",
    "Draft outline (deterministic fallback, no live model call):",
    "",
    `1. Opening: restate the brief in one sentence.`,
    `2. Body: expand the brief into three short points.`,
    `3. Closing: add one clear next step for the reader.`,
    "",
    "Brief:",
    input.brief,
  ].join("\n");
  return { title, draft };
}

/**
 * Drafts marketing or DevRel content with Sarvam 105B. When a target
 * language other than English is chosen, the draft is translated with
 * Mayura or Sarvam Translate. The draft is always labelled as AI-generated
 * so a person reviews it before publishing.
 */
export async function generateContent(input: {
  brief: string;
  format: ContentFormat;
  tone: ContentTone;
  language: string;
  audience?: string;
  organisationName?: string;
  primaryModel?: string;
  fallbackModel?: string;
}): Promise<ContentStudioResult> {
  const brief = input.brief.trim();
  const caveats = [
    "AI-generated draft. A person must review and edit before publishing.",
  ];
  const fallback = deterministicDraft({
    brief,
    format: input.format,
    tone: input.tone,
  });

  const chat = await runSarvamChat({
    messages: [
      {
        role: "system",
        content:
          "You are a DevRel content writer. Write in clear, simple English. Never invent statistics, names or quotes. If the brief lacks a fact, leave a short placeholder in square brackets instead of guessing.",
      },
      {
        role: "user",
        content: [
          `Organisation: ${input.organisationName ?? "the DevRel team"}`,
          `Audience: ${input.audience?.trim() || "developers and community ambassadors"}`,
          `Format: ${formatInstruction(input.format)}`,
          `Tone: ${input.tone}`,
          "",
          "Brief:",
          brief,
        ].join("\n"),
      },
    ],
    task: "copilot",
    primaryModel: input.primaryModel,
    fallbackModel: input.fallbackModel,
    maxTokens: 900,
    temperature: 0.5,
  });

  if (!chat.liveModelCall) {
    return {
      title: fallback.title,
      draft: fallback.draft,
      format: input.format,
      tone: input.tone,
      language: input.language,
      languageLabel: languageLabel(input.language),
      modelId: chat.modelId,
      liveModelCall: false,
      usedFallback: false,
      translated: false,
      caveats,
    };
  }

  let draft = chat.content;
  let translated = false;
  if (input.language !== "en-IN") {
    try {
      const result = await translateText({
        text: draft,
        targetLanguage: input.language,
        sourceLanguage: "en-IN",
      });
      draft = result.translatedText;
      translated = true;
    } catch {
      caveats.push(
        "Translation was not available, so the draft is in English.",
      );
    }
  }

  const title =
    draft
      .split(/\n/)
      .map((line) => line.replace(/^#+\s*/, "").trim())
      .find((line) => line.length > 0)
      ?.slice(0, 120) ?? fallback.title;

  return {
    title,
    draft,
    format: input.format,
    tone: input.tone,
    language: input.language,
    languageLabel: languageLabel(input.language),
    modelId: chat.modelId,
    liveModelCall: true,
    usedFallback: chat.usedFallback,
    translated,
    caveats,
  };
}
