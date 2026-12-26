"use client";

import { useRef, useState } from "react";
import {
  Alert,
  buttonPrimary,
  ProvenanceBadge,
} from "@/components/ui";
import Markdown from "@/components/markdown";
import VoiceNoteButton from "@/components/voice-note-button";
import { SARVAM_LANGUAGES } from "@/lib/sarvam/languages";

type VoiceAgentResult = {
  transcript: string;
  reply: string;
  modelId: string;
  liveModelCall: boolean;
  language: string;
  languageLabel: string;
  translated: boolean;
  caveats: string[];
  audioBase64: string | null;
  mimeType: string | null;
};

export default function VoiceAgentPanel({
  organisationId,
}: {
  organisationId: string;
}) {
  const [language, setLanguage] = useState("en-IN");
  const [text, setText] = useState("");
  const [result, setResult] = useState<VoiceAgentResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inFlightRef = useRef(false);

  async function send(message: string) {
    const trimmed = message.trim();
    if (!trimmed) {
      setError("Say or type a message.");
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/voice/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          organisationId,
          language,
          speak: true,
        }),
      });
      const body = (await response.json().catch(() => null)) as
        | (VoiceAgentResult & { error?: string })
        | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not run the voice agent.");
        return;
      }
      setResult(body);
      setText("");
      if (body?.audioBase64) {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
        }
        const audio = new Audio(
          `data:${body.mimeType ?? "audio/wav"};base64,${body.audioBase64}`,
        );
        audioRef.current = audio;
        void audio.play().catch(() => undefined);
      }
    } catch {
      setError(
        "Could not run the voice agent. Check your connection and try again.",
      );
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Language
          </span>
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
          >
            {SARVAM_LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label} ({item.nativeLabel})
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <VoiceNoteButton
            organisationId={organisationId}
            endpoint="/api/voice/transcribe"
            label="Speak to the agent"
            onTranscript={(transcript) => void send(transcript)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1 text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Or type a message
          </span>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={2000}
            placeholder="Ask the voice agent..."
            className="w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-sm"
          />
        </label>
        <button
          type="button"
          onClick={() => void send(text)}
          disabled={pending}
          className={buttonPrimary}
        >
          {pending ? "Thinking..." : "Send"}
        </button>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      {result ? (
        <div className="space-y-3 rounded-card border border-border bg-surface-muted/60 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <ProvenanceBadge
              label={
                result.liveModelCall
                  ? `live · ${result.modelId}`
                  : "deterministic fallback"
              }
              tone={result.liveModelCall ? "green" : "amber"}
            />
            <ProvenanceBadge label={result.languageLabel} tone="blue" />
            {result.translated ? (
              <ProvenanceBadge label="translated" tone="blue" />
            ) : null}
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              You said
            </p>
            <p className="mt-1 text-sm text-ink">{result.transcript}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              Agent reply
            </p>
            <div className="mt-1">
              <Markdown text={result.reply} />
            </div>
          </div>
          {result.audioBase64 ? (
            <audio
              controls
              src={`data:${result.mimeType ?? "audio/wav"};base64,${result.audioBase64}`}
              className="w-full"
            />
          ) : null}
          {result.caveats.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-xs text-ink-muted">
              {result.caveats.map((caveat) => (
                <li key={caveat}>{caveat}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
