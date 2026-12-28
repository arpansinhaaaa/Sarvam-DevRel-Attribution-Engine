"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import BrandingFields from "@/components/branding-fields";
import { DEFAULT_ACCENT_COLOR } from "@/lib/branding";

export default function CreateOrganisationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [seedDemoData, setSeedDemoData] = useState(false);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [accentColor, setAccentColor] = useState(DEFAULT_ACCENT_COLOR);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/organisations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          seedDemoData,
          ...(logoDataUrl ? { logoDataUrl } : {}),
          ...(accentColor && accentColor !== DEFAULT_ACCENT_COLOR
            ? { accentColor }
            : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not create the organisation.");
        submittingRef.current = false;
        setPending(false);
        return;
      }
      router.refresh();
    } catch {
      setError(
        "Could not create the organisation. Check your connection and try again.",
      );
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-sm"
    >
      <div>
        <h2 className="text-lg font-semibold text-ink">
          Create your organisation
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          You become the organisation owner and can invite your DevRel team
          and ambassadors afterwards.
        </p>
      </div>
      <div>
        <label
          htmlFor="organisation-name"
          className="block text-sm font-medium text-ink"
        >
          Organisation name
        </label>
        <input
          id="organisation-name"
          type="text"
          required
          minLength={2}
          aria-describedby={error ? "organisation-error" : undefined}
          aria-invalid={error ? true : undefined}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none transition-colors focus:border-brand"
        />
      </div>
      <label className="flex min-h-11 items-start gap-2 text-sm text-ink-muted">
        <input
          type="checkbox"
          checked={seedDemoData}
          onChange={(event) => setSeedDemoData(event.target.checked)}
          disabled={pending}
          className="mt-0.5 size-4 accent-brand"
        />
        <span>
          Include demo data
          <span className="mt-0.5 block text-xs text-ink-muted">
            Adds sample campaigns, events, ambassadors and developers so you
            can explore the workspace immediately.
          </span>
        </span>
      </label>
      <BrandingFields
        logoDataUrl={logoDataUrl}
        accentColor={accentColor}
        onLogoChange={setLogoDataUrl}
        onAccentChange={setAccentColor}
        disabled={pending}
      />
      {error ? (
        <p
          id="organisation-error"
          role="alert"
          className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
        >
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 w-full rounded-lg bg-brand px-3 py-2 text-sm font-medium text-on-brand disabled:opacity-60"
      >
        {pending
          ? seedDemoData
            ? "Creating organisation and demo data..."
            : "Creating..."
          : "Create organisation"}
      </button>
    </form>
  );
}
