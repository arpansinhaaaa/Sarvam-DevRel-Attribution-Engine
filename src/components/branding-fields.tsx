"use client";

import { useRef, useState } from "react";
import {
  Alert,
  buttonGhost,
  buttonSecondary,
  fieldClass,
  labelClass,
} from "@/components/ui";
import {
  ACCENT_COLOR_PRESETS,
  BRANDING_LOGO_MAX_BYTES,
  BRANDING_LOGO_TYPES,
  DEFAULT_ACCENT_COLOR,
  validateAccentColor,
  validateLogoDataUrl,
} from "@/lib/branding";

/**
 * Optional logo upload and accent colour picker. Used during signup and
 * workspace creation. Both fields are optional; the default brand is used
 * when they are left empty.
 */
export default function BrandingFields({
  logoDataUrl,
  accentColor,
  onLogoChange,
  onAccentChange,
  disabled = false,
}: {
  logoDataUrl: string | null;
  accentColor: string;
  onLogoChange: (value: string | null) => void;
  onAccentChange: (value: string) => void;
  disabled?: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [accentError, setAccentError] = useState<string | null>(null);

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    if (
      !(BRANDING_LOGO_TYPES as readonly string[]).includes(file.type)
    ) {
      setLogoError("Logo must be a PNG, JPEG or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > BRANDING_LOGO_MAX_BYTES) {
      setLogoError("Logo must be 200 KB or smaller.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const validated = validateLogoDataUrl(result);
      if (!validated.ok) {
        setLogoError(validated.error);
        return;
      }
      onLogoChange(validated.value);
    };
    reader.onerror = () => setLogoError("Could not read the logo file.");
    reader.readAsDataURL(file);
  }

  function handleAccent(value: string) {
    onAccentChange(value);
    if (!value) {
      setAccentError(null);
      return;
    }
    const validated = validateAccentColor(value);
    setAccentError(validated.ok ? null : validated.error);
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-page p-4">
      <div>
        <p className="text-sm font-semibold text-ink">
          Company branding (optional)
        </p>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          Add a logo and an accent colour. You can change them later in
          Organisation Setup.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="branding-logo" className={labelClass}>
            Logo
          </label>
          <div className="mt-1 flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface">
              {logoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoDataUrl}
                  alt="Organisation logo preview"
                  className="size-full object-contain"
                />
              ) : (
                <span className="text-[10px] font-semibold text-ink-muted">
                  No logo
                </span>
              )}
            </span>
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                id="branding-logo"
                type="file"
                accept={BRANDING_LOGO_TYPES.join(",")}
                onChange={handleFile}
                disabled={disabled}
                className="sr-only"
              />
              <button
                type="button"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                className={buttonSecondary}
              >
                {logoDataUrl ? "Replace logo" : "Upload logo"}
              </button>
              {logoDataUrl ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onLogoChange(null);
                    setLogoError(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className={buttonGhost}
                >
                  Remove
                </button>
              ) : null}
            </div>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            PNG, JPEG or WebP, up to 200 KB. SVG is not accepted.
          </p>
          {logoError ? (
            <div className="mt-2">
              <Alert tone="danger">{logoError}</Alert>
            </div>
          ) : null}
        </div>

        <div>
          <label htmlFor="branding-accent" className={labelClass}>
            Accent colour
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <input
              id="branding-accent"
              type="color"
              value={accentColor || DEFAULT_ACCENT_COLOR}
              onChange={(event) => handleAccent(event.target.value)}
              disabled={disabled}
              className="h-11 w-14 cursor-pointer rounded-control border border-border bg-surface p-1"
            />
            <input
              type="text"
              aria-label="Accent colour hex value"
              value={accentColor}
              onChange={(event) => handleAccent(event.target.value)}
              placeholder={DEFAULT_ACCENT_COLOR}
              disabled={disabled}
              className={`${fieldClass} w-32`}
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => handleAccent(DEFAULT_ACCENT_COLOR)}
              className={buttonGhost}
            >
              Reset
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ACCENT_COLOR_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                disabled={disabled}
                aria-label={`Use ${preset.name} accent colour`}
                title={preset.name}
                onClick={() => handleAccent(preset.value)}
                className="inline-flex size-11 items-center justify-center rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={`size-7 rounded-full border-2 ${
                    accentColor.toLowerCase() === preset.value
                      ? "border-ink"
                      : "border-border"
                  }`}
                  style={{ backgroundColor: preset.value }}
                />
              </button>
            ))}
          </div>
          {accentError ? (
            <div className="mt-2">
              <Alert tone="danger">{accentError}</Alert>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
