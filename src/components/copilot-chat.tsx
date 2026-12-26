"use client";

import { useRef, useState } from "react";
import { Alert, ProvenanceBadge } from "@/components/ui";
import VoiceNoteButton from "@/components/voice-note-button";

export type CopilotEvidence = {
  key: string;
  label: string;
  value: string;
  provenance: string;
};

export type CopilotAnswer = {
  question: string;
  intent: string;
  answer: string;
  modelId: string;
  liveModelCall: boolean;
  evidence: CopilotEvidence[];
  caveats: string[];
  periodLabel: string;
};

const PROVENANCE_LABEL: Record<string, string> = {
  verified: "Verified",
  observed: "Observed",
  derived: "Derived",
  not_connected: "Not connected",
};

export default function CopilotChat({
  organisationId,
  suggestedQuestions,
}: {
  organisationId: string;
  suggestedQuestions: string[];
}) {
  const [question, setQuestion] = useState("");
  const [lastQuestion, setLastQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<CopilotAnswer[]>([]);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const askRef = useRef(false);

  async function ask(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < 3) {
      setError("Ask a question with at least 3 characters.");
      return;
    }
    if (askRef.current) return;
    askRef.current = true;
    setLastQuestion(trimmed);
    setPending(true);
    setError(null);
    setAudioError(null);
    try {
      const response = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, question: trimmed }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not answer the question.");
        return;
      }
      const body = (await response.json()) as CopilotAnswer;
      setAnswers((current) => [body, ...current]);
      setQuestion("");
    } catch {
      setError(
        "Could not answer the question. Check your connection and try again.",
      );
    } finally {
      askRef.current = false;
      setPending(false);
    }
  }

  async function listen(answer: CopilotAnswer, index: number) {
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
        body: JSON.stringify({ text: answer.answer }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setSpeakingIndex(null);
        setAudioError(body?.error ?? "Could not create the audio summary.");
        return;
      }
      const body = (await response.json()) as {
        audioBase64: string;
        mimeType: string;
      };
      const audio = new Audio(
        `data:${body.mimeType};base64,${body.audioBase64}`,
      );
      audioRef.current = audio;
      audio.onended = () => setSpeakingIndex(null);
      audio.onerror = () => {
        setSpeakingIndex(null);
        setAudioError("Could not play the audio summary.");
      };
      try {
        await audio.play();
      } catch {
        setSpeakingIndex(null);
        setAudioError("The browser blocked audio playback. Try again.");
      }
    } catch {
      setSpeakingIndex(null);
      setAudioError(
        "Could not create the audio summary. Check your connection and try again.",
      );
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
          Suggested questions
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {suggestedQuestions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => void ask(item)}
              disabled={pending}
              className="rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-400 hover:bg-neutral-50 disabled:opacity-60"
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void ask(question);
        }}
        className="space-y-2"
      >
        <label htmlFor="copilot-question" className="sr-only">
          Ask the DevRel Copilot
        </label>
        <textarea
          id="copilot-question"
          rows={2}
          maxLength={500}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about ambassadors, sources, campaigns, retention or geography..."
          className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-900"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-60"
          >
            {pending ? "Thinking..." : "Ask Copilot"}
          </button>
          <VoiceNoteButton
            organisationId={organisationId}
            endpoint="/api/voice/transcribe"
            label="Ask by voice"
            onTranscript={(text) =>
              setQuestion((current) =>
                current.trim() ? `${current.trim()} ${text}` : text,
              )
            }
          />
        </div>
      </form>

      {error ? (
        <div className="flex flex-wrap items-center gap-2">
          <Alert tone="danger">{error}</Alert>
          {lastQuestion && !pending ? (
            <button
              type="button"
              onClick={() => void ask(lastQuestion)}
              className="rounded-control border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-subtle"
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}
      {audioError ? <Alert tone="warning">{audioError}</Alert> : null}

      {pending ? (
        <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-500 shadow-sm">
          <span className="flex gap-1" aria-hidden="true">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:-0.2s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:-0.1s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400" />
          </span>
          Checking stored aggregates...
        </div>
      ) : null}

      {answers.length === 0 && !pending ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50/60 p-6 text-center">
          <p className="text-sm font-medium text-neutral-900">
            Ask a question to get started
          </p>
          <p className="mt-1 text-sm text-neutral-600">
            Answers use stored aggregates only, and every answer shows its
            evidence and caveats.
          </p>
        </div>
      ) : (
        <ul className="space-y-4" aria-live="polite">
          {answers.map((answer, index) => (
            <li
              key={`${answer.question}-${index}`}
              className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-sm font-semibold text-neutral-900">
                  {answer.question}
                </p>
                <button
                  type="button"
                  onClick={() => void listen(answer, index)}
                  className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
                >
                  {speakingIndex === index ? "Stop audio" : "Listen"}
                </button>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <ProvenanceBadge
                  label={
                    answer.liveModelCall
                      ? "Live model call"
                      : "Deterministic fallback"
                  }
                  tone={answer.liveModelCall ? "blue" : "neutral"}
                />
                <span className="text-xs text-neutral-500">
                  model {answer.modelId} · {answer.periodLabel}
                </span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-neutral-800">
                {answer.answer}
              </p>

              {answer.evidence.length > 0 ? (
                <div className="mt-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                    Evidence
                  </p>
                  <ul className="mt-1.5 flex flex-wrap gap-2">
                    {answer.evidence.map((item) => (
                      <li
                        key={item.key}
                        className="rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs text-neutral-700"
                      >
                        <span className="font-medium">{item.label}:</span>{" "}
                        {item.value}{" "}
                        <span className="text-neutral-500">
                          (
                          {PROVENANCE_LABEL[item.provenance] ??
                            item.provenance}
                          )
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {answer.caveats.length > 0 ? (
                <div className="mt-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                    Caveats
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-neutral-600">
                    {answer.caveats.map((caveat) => (
                      <li key={caveat}>{caveat}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
