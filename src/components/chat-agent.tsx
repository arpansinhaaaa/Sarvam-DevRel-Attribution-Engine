"use client";

import { useRef, useState } from "react";
import {
  Alert,
  buttonPrimary,
  buttonSecondary,
  ProvenanceBadge,
} from "@/components/ui";
import VoiceNoteButton from "@/components/voice-note-button";
import { SARVAM_LANGUAGES } from "@/lib/sarvam/languages";

type ChatTurn = { role: "user" | "assistant"; content: string };

type ChatAgentResult = {
  reply: string;
  modelId: string;
  liveModelCall: boolean;
  language: string;
  languageLabel: string;
  translated: boolean;
  attachmentSummary: string | null;
  usedDocumentAI: boolean;
  caveats: string[];
};

type Message = {
  role: "user" | "assistant";
  content: string;
  meta?: Partial<ChatAgentResult>;
};

export default function ChatAgent({
  organisationId,
  suggestedPrompts,
}: {
  organisationId: string;
  suggestedPrompts: string[];
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("en-IN");
  const [file, setFile] = useState<File | null>(null);
  const [googleFormUrl, setGoogleFormUrl] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inFlightRef = useRef(false);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed && !file && !googleFormUrl.trim()) {
      setError("Type a message or attach a file.");
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setPending(true);
    setError(null);
    setAudioError(null);
    const history: ChatTurn[] = messages
      .slice(-10)
      .map((message) => ({ role: message.role, content: message.content }));
    const userContent =
      trimmed ||
      (file ? `Uploaded ${file.name}` : `Google Form: ${googleFormUrl.trim()}`);
    setMessages((current) => [
      ...current,
      { role: "user", content: userContent },
    ]);
    try {
      const form = new FormData();
      form.append("message", trimmed);
      form.append("organisationId", organisationId);
      form.append("language", language);
      form.append("history", JSON.stringify(history));
      if (file) {
        form.append("file", file, file.name);
        form.append("filename", file.name);
      }
      if (googleFormUrl.trim()) {
        form.append("googleFormUrl", googleFormUrl.trim());
      }
      const response = await fetch("/api/chat", {
        method: "POST",
        body: form,
      });
      const body = (await response.json().catch(() => null)) as
        | (ChatAgentResult & { error?: string })
        | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not answer right now.");
        return;
      }
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: body?.reply ?? "",
          meta: body ?? undefined,
        },
      ]);
      setInput("");
      setFile(null);
      setGoogleFormUrl("");
    } catch {
      setError(
        "Could not answer right now. Check your connection and try again.",
      );
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  async function speak(message: Message, index: number) {
    setAudioError(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (speakingIndex === index) {
      setSpeakingIndex(null);
      return;
    }
    setSpeakingIndex(index);
    try {
      const response = await fetch("/api/voice/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: message.content,
          languageCode: language,
        }),
      });
      const body = (await response.json().catch(() => null)) as
        | { audioBase64?: string; mimeType?: string; error?: string }
        | null;
      if (!response.ok || !body?.audioBase64) {
        setSpeakingIndex(null);
        setAudioError(body?.error ?? "Could not create the audio.");
        return;
      }
      const audio = new Audio(
        `data:${body.mimeType ?? "audio/wav"};base64,${body.audioBase64}`,
      );
      audioRef.current = audio;
      audio.onended = () => setSpeakingIndex(null);
      audio.onerror = () => {
        setSpeakingIndex(null);
        setAudioError("Could not play the audio.");
      };
      await audio.play();
    } catch {
      setSpeakingIndex(null);
      setAudioError("Could not create the audio.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Reply language
          </span>
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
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
            label="Voice input"
            onTranscript={(transcript) => void send(transcript)}
          />
        </div>
      </div>

      {messages.length === 0 ? (
        <div className="rounded-card border border-dashed border-border-strong bg-surface-muted/60 p-4">
          <p className="text-sm font-medium text-ink">
            Ask anything about the product or upload data
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Upload a CSV, image, PDF or Google Forms link. Images and PDFs use
            Document AI (Sarvam Vision).
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void send(prompt)}
                className={buttonSecondary}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`rounded-card border p-3 ${
                message.role === "user"
                  ? "border-border bg-surface-muted/60"
                  : "border-border bg-surface"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  {message.role === "user" ? "You" : "Assistant"}
                </span>
                {message.role === "assistant" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {message.meta?.liveModelCall !== undefined ? (
                      <ProvenanceBadge
                        label={
                          message.meta.liveModelCall
                            ? `live · ${message.meta.modelId}`
                            : "deterministic fallback"
                        }
                        tone={message.meta.liveModelCall ? "green" : "amber"}
                      />
                    ) : null}
                    {message.meta?.usedDocumentAI ? (
                      <ProvenanceBadge label="Document AI" tone="blue" />
                    ) : null}
                    {message.meta?.translated ? (
                      <ProvenanceBadge label="translated" tone="blue" />
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void speak(message, index)}
                      className={buttonSecondary}
                    >
                      {speakingIndex === index ? "Stop" : "Play"}
                    </button>
                  </div>
                ) : null}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {message.content}
              </p>
              {message.meta?.caveats && message.meta.caveats.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-ink-muted">
                  {message.meta.caveats.map((caveat) => (
                    <li key={caveat}>{caveat}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </div>
      )}

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {audioError ? <Alert tone="warning">{audioError}</Alert> : null}

      <div className="space-y-2 rounded-card border border-border bg-surface p-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 text-sm">
            <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
              Message
            </span>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={4000}
              placeholder="Ask anything..."
              className="w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-sm"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(input);
                }
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => void send(input)}
            disabled={pending}
            className={buttonPrimary}
          >
            {pending ? "Thinking..." : "Send"}
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
              Attach CSV, image, PDF or text
            </span>
            <input
              type="file"
              accept=".csv,.pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
              Or a Google Forms link
            </span>
            <input
              value={googleFormUrl}
              onChange={(event) => setGoogleFormUrl(event.target.value)}
              placeholder="https://docs.google.com/forms/..."
              className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
