"use client";

import { useEffect, useRef, useState } from "react";

type RecorderState = "idle" | "recording" | "uploading";

function extensionForMimeType(mimeType: string): string {
  const normalized = mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
  switch (normalized) {
    case "audio/mp4":
    case "audio/m4a":
    case "audio/x-m4a":
      return "m4a";
    case "audio/ogg":
      return "ogg";
    case "audio/wav":
    case "audio/x-wav":
    case "audio/wave":
      return "wav";
    case "audio/mpeg":
      return "mp3";
    case "audio/webm":
    default:
      return "webm";
  }
}

/**
 * Records a short voice note with the browser microphone, sends it to
 * /api/voice/dictate (Sarvam Dictate), and hands the transcript back so the
 * user can edit it before saving. Audio is not stored by this app.
 */
export default function VoiceNoteButton({
  organisationId,
  onTranscript,
  label = "Voice note",
  endpoint = "/api/voice/dictate",
}: {
  organisationId?: string;
  onTranscript: (text: string) => void;
  label?: string;
  endpoint?: "/api/voice/dictate" | "/api/voice/transcribe";
}) {
  const [state, setState] = useState<RecorderState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastBlobRef = useRef<Blob | null>(null);
  const uploadingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function startRecording() {
    setError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("This browser cannot record audio. Type the note instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stopTracks();
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        void uploadRecording(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setState("recording");
      timerRef.current = setInterval(() => {
        setSeconds((value) => {
          if (value >= 29) {
            recorderRef.current?.stop();
            if (timerRef.current) clearInterval(timerRef.current);
            return 30;
          }
          return value + 1;
        });
      }, 1000);
    } catch {
      setError("Microphone permission was denied. Type the note instead.");
    }
  }

  function stopRecording() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
  }

  async function uploadRecording(blob: Blob) {
    if (uploadingRef.current) return;
    uploadingRef.current = true;
    lastBlobRef.current = blob;
    setState("uploading");
    setError(null);
    const form = new FormData();
    form.append(
      "file",
      blob,
      `voice-note.${extensionForMimeType(blob.type)}`,
    );
    if (organisationId) form.append("organisationId", organisationId);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        body: form,
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not transcribe the voice note.");
        return;
      }
      const body = (await response.json()) as { transcript?: string };
      const transcript = body.transcript?.trim();
      if (!transcript) {
        setError("No speech was detected. Try again or type the note.");
        return;
      }
      onTranscript(transcript);
    } catch {
      setError(
        "Could not transcribe the voice note. Check your connection and try again.",
      );
    } finally {
      uploadingRef.current = false;
      setState("idle");
    }
  }

  return (
    <div className="mt-1 flex flex-wrap items-center gap-2">
      {state === "recording" ? (
        <button
          type="button"
          onClick={stopRecording}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-100"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
          Stop recording ({seconds}s)
        </button>
      ) : (
        <button
          type="button"
          onClick={startRecording}
          disabled={state === "uploading"}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-60"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="9" y="2" width="6" height="12" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0" />
            <path d="M12 17v5" />
          </svg>
          {state === "uploading" ? "Transcribing..." : label}
        </button>
      )}
      {state === "recording" ? (
        <span className="text-xs text-neutral-500">
          Speak for up to 30 seconds. Stop when done.
        </span>
      ) : null}
      {error ? (
        <span className="flex flex-wrap items-center gap-2 text-xs text-red-700" role="alert">
          <span>{error}</span>
          {lastBlobRef.current && state === "idle" ? (
            <button
              type="button"
              onClick={() => {
                if (lastBlobRef.current) void uploadRecording(lastBlobRef.current);
              }}
              className="rounded-control border border-red-300 bg-white px-2 py-0.5 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              Retry
            </button>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
