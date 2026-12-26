import { sarvamTranslate, type SarvamTranslateMode } from "./client";
import {
  DEFAULT_LANGUAGE_CODE,
  isSarvamLanguage,
  languageLabel,
  translationModelForText,
} from "./languages";

export class TranslateError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "TranslateError";
    this.status = status;
  }
}

export type TranslateResult = {
  sourceText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  targetLanguageLabel: string;
  model: string;
};

/**
 * Translates text with Mayura (short and medium text) or Sarvam Translate
 * (long-form text). The model is chosen from the text length unless the
 * caller asks for a specific one.
 */
export async function translateText(input: {
  text: string;
  targetLanguage: string;
  sourceLanguage?: string;
  model?: string | null;
  mode?: SarvamTranslateMode;
}): Promise<TranslateResult> {
  const text = input.text.trim();
  if (!text) {
    throw new TranslateError("Add some text to translate.");
  }
  if (text.length > 20_000) {
    throw new TranslateError("Keep the text under 20,000 characters.");
  }
  if (!isSarvamLanguage(input.targetLanguage)) {
    throw new TranslateError("Choose a supported target language.");
  }
  const sourceLanguage = input.sourceLanguage ?? "auto";
  if (sourceLanguage !== "auto" && !isSarvamLanguage(sourceLanguage)) {
    throw new TranslateError("Choose a supported source language.");
  }

  const model = translationModelForText(text, input.model);
  const result = await sarvamTranslate({
    text,
    targetLanguage: input.targetLanguage,
    sourceLanguage,
    model,
    mode: input.mode,
  });

  return {
    sourceText: text,
    translatedText: result.translatedText,
    sourceLanguage,
    targetLanguage: input.targetLanguage,
    targetLanguageLabel: languageLabel(input.targetLanguage),
    model: result.model,
  };
}

export function defaultTargetLanguage(): string {
  return DEFAULT_LANGUAGE_CODE;
}
