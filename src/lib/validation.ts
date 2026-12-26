import { z } from "zod";

const uuidSchema = z.string().uuid();

/** True when the value is a canonical UUID accepted by Postgres uuid columns. */
export function isUuid(value: string): boolean {
  return uuidSchema.safeParse(value).success;
}

/**
 * URL schema that only accepts http and https. Zod's `.url()` also accepts
 * schemes such as javascript:, data: and mailto:, so the protocol is checked
 * explicitly before the value reaches storage or rendering.
 */
export const httpUrlSchema = z
  .string()
  .trim()
  .url()
  .max(500)
  .refine(
    (value) => {
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must use http or https." },
  );
