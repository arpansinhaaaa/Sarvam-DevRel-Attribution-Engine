"use client";

import { useRef, useState } from "react";
import { Alert, buttonPrimary, buttonSecondary } from "@/components/ui";
import { SARVAM_LANGUAGES } from "@/lib/sarvam/languages";

type TranslateResult = {
  sourceText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  targetLanguageLabel: string;
  model: string;
};

export default function TranslatePanel({
  defaultTarget = "hi-IN",
}: {
  defaultTarget?: string;
}) {
  const [text, setText] = useState("");
  const [sourceLanguage, setSourceLanguage] = useState("auto");
  const [targetLanguage, setTargetLanguage] = useState(defaultTarget);
  const [model, setModel] = useState("auto");
  const [result, setResult] = useState<TranslateResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inFlightRef = useRef(false);

  async function translate() {
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Add some text to translate.");
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setPending(true);
    setError(null);
    setAudioError(null);
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          targetLanguage,
          sourceLanguage:
            sourceLanguage === "auto" ? undefined : sourceLanguage,
          model: model === "auto" ? undefined : model,
        }),
      });
      const body = (await response.json().catch(() => null)) as
        | (TranslateResult & { error?: string })
        | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not translate the text.");
        return;
      }
      setResult(body);
    } catch {
      setError(
        "Could not translate the text. Check your connection and try again.",
      );
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  async function speak() {
    if (!result) return;
    setAudioError(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (speaking) {
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    try {
      const response = await fetch("/api/voice/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: result.translatedText,
          languageCode: result.targetLanguage,
        }),
      });
      const body = (await response.json().catch(() => null)) as
        | { audioBase64?: string; mimeType?: string; error?: string }
        | null;
      if (!response.ok || !body?.audioBase64) {
        setSpeaking(false);
        setAudioError(body?.error ?? "Could not create the audio.");
        return;
      }
      const audio = new Audio(
        `data:${body.mimeType ?? "audio/wav"};base64,${body.audioBase64}`,
      );
      audioRef.current = audio;
      audio.onended = () => setSpeaking(false);
      audio.onerror = () => {
        setSpeaking(false);
        setAudioError("Could not play the audio.");
      };
      await audio.play();
    } catch {
      setSpeaking(false);
      setAudioError("Could not create the audio.");
    }
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.translatedText);
    } catch {
      // Clipboard may be unavailable; the text is still on screen.
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            From
          </span>
          <select
            value={sourceLanguage}
            onChange={(event) => setSourceLanguage(event.target.value)}
            className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
          >
            <option value="auto">Detect language</option>
            {SARVAM_LANGUAGES.map((language) => (
              <option key={language.code} value={language.code}>
                {language.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            To
          </span>
          <select
            value={targetLanguage}
            onChange={(event) => setTargetLanguage(event.target.value)}
            className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
          >
            {SARVAM_LANGUAGES.map((language) => (
              <option key={language.code} value={language.code}>
                {language.label} ({language.nativeLabel})
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Model
          </span>
          <select
            value={model}
            onChange={(event) => setModel(event.target.value)}
            className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
          >
            <option value="auto">Auto (Mayura / Sarvam Translate)</option>
            <option value="mayura:v1">Mayura (short and medium)</option>
            <option value="sarvam-translate:v1">
              Sarvam Translate (long-form)
            </option>
          </select>
        </label>
      </div>

      <label className="block text-sm">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
          Text
        </span>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={6}
          maxLength={20000}
          placeholder="Paste text to translate..."
          className="w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-sm"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void translate()}
          disabled={pending}
          className={buttonPrimary}
        >
          {pending ? "Translating..." : "Translate"}
        </button>
        <span className="text-xs text-ink-muted">
          {text.length.toLocaleString()} / 20,000 characters
        </span>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {audioError ? <Alert tone="warning">{audioError}</Alert> : null}

      {result ? (
        <div className="rounded-card border border-border bg-surface-muted/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              {result.targetLanguageLabel} · {result.model}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void copy()}
                className={buttonSecondary}
              >
                Copy
              </button>
              <button
                type="button"
                onClick={() => void speak()}
                className={buttonSecondary}
              >
                {speaking ? "Stop" : "Play"}
              </button>
            </div>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink">
            {result.translatedText}
          </p>
        </div>
      ) : null}
    </div>
  );
}
