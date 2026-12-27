"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import BrandingFields from "@/components/branding-fields";
import { Alert, buttonPrimary } from "@/components/ui";
import { DEFAULT_ACCENT_COLOR } from "@/lib/branding";

/**
 * Organisation Setup branding form. Owners, admins and programme managers
 * can upload a logo and choose an accent colour.
 */
export default function BrandingForm({
  organisationId,
  initialLogoDataUrl,
  initialAccentColor,
  canConfigure,
}: {
  organisationId: string;
  initialLogoDataUrl: string | null;
  initialAccentColor: string | null;
  canConfigure: boolean;
}) {
  const router = useRouter();
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(
    initialLogoDataUrl,
  );
  const [accentColor, setAccentColor] = useState(
    initialAccentColor ?? DEFAULT_ACCENT_COLOR,
  );
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  if (!canConfigure) {
    return (
      <p className="text-sm text-ink-muted">
        Only owners, admins and programme managers can change branding.
      </p>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(
        `/api/organisations/${organisationId}/branding`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            logoDataUrl: logoDataUrl ?? null,
            accentColor:
              accentColor && accentColor !== DEFAULT_ACCENT_COLOR
                ? accentColor
                : null,
          }),
        },
      );
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not save branding.");
        return;
      }
      setMessage("Branding saved.");
      router.refresh();
    } catch {
      setError("Could not save branding. Check your connection and try again.");
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <BrandingFields
        logoDataUrl={logoDataUrl}
        accentColor={accentColor}
        onLogoChange={setLogoDataUrl}
        onAccentChange={setAccentColor}
        disabled={pending}
      />
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      <button type="submit" disabled={pending} className={buttonPrimary}>
        {pending ? "Saving..." : "Save branding"}
      </button>
    </form>
  );
}
