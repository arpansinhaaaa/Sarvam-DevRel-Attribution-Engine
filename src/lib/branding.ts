export const BRANDING_LOGO_MAX_BYTES = 200 * 1024;
export const BRANDING_LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const DEFAULT_ACCENT_COLOR = "#3347e8";
export const INK_COLOR = "#171a3d";
export const WHITE_COLOR = "#ffffff";

/** Preset accent colours that pass the contrast check. */
export const ACCENT_COLOR_PRESETS = [
  { name: "Indigo", value: "#3347e8" },
  { name: "Teal", value: "#0f766e" },
  { name: "Forest", value: "#15803d" },
  { name: "Plum", value: "#7e22ce" },
  { name: "Crimson", value: "#b91c1c" },
  { name: "Slate", value: "#334155" },
] as const;

export type BrandingValidationResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

const DATA_URL_PATTERN =
  /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = hex.replace("#", "");
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

function channelLuminance(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

export function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

function base64ByteLength(base64: string): number {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function matchesMagicBytes(mime: string, bytes: Uint8Array): boolean {
  if (mime === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mime === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }
  if (mime === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

/**
 * Validates a logo data URL. Only PNG, JPEG and WebP are accepted, the file
 * must be at most 200 KB, and the decoded bytes must match the declared type.
 * SVG is rejected on purpose.
 */
export function validateLogoDataUrl(value: string): BrandingValidationResult {
  const trimmed = value.trim();
  const match = DATA_URL_PATTERN.exec(trimmed);
  if (!match) {
    return {
      ok: false,
      error: "Logo must be a PNG, JPEG or WebP image.",
    };
  }
  const mime = match[1];
  const base64 = match[2];
  if (base64ByteLength(base64) > BRANDING_LOGO_MAX_BYTES) {
    return {
      ok: false,
      error: "Logo must be 200 KB or smaller.",
    };
  }
  let bytes: Uint8Array;
  try {
    const binary = atob(base64);
    bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
  } catch {
    return { ok: false, error: "Logo data is not valid base64." };
  }
  if (!matchesMagicBytes(mime, bytes)) {
    return {
      ok: false,
      error: "Logo file contents do not match the image type.",
    };
  }
  return { ok: true, value: trimmed };
}

/**
 * Validates an accent colour. It must be a six-digit hex value with enough
 * contrast against white for text and enough separation from the ink colour.
 */
export function validateAccentColor(value: string): BrandingValidationResult {
  const trimmed = value.trim();
  if (!HEX_PATTERN.test(trimmed)) {
    return { ok: false, error: "Accent colour must be a hex value like #3347e8." };
  }
  const normalized = trimmed.toLowerCase();
  const againstWhite = contrastRatio(normalized, WHITE_COLOR);
  if (againstWhite < 4.5) {
    return {
      ok: false,
      error:
        "Accent colour needs at least 4.5:1 contrast against white for readable text.",
    };
  }
  const againstInk = contrastRatio(normalized, INK_COLOR);
  if (againstInk < 1.5) {
    return {
      ok: false,
      error: "Accent colour is too close to the ink colour.",
    };
  }
  return { ok: true, value: normalized };
}

/** Returns a validated accent colour or null when the value is invalid. */
export function normalizeAccentColor(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const result = validateAccentColor(value);
  return result.ok ? result.value : null;
}

/** Returns a validated logo data URL or null when the value is invalid. */
export function normalizeLogoDataUrl(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const result = validateLogoDataUrl(value);
  return result.ok ? result.value : null;
}
