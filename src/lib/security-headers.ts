export type SecurityHeaderOptions = {
  nodeEnv?: string;
  appUrl?: string;
};

/**
 * Content Security Policy for the app.
 *
 * Next.js hydration uses inline scripts and Recharts/React use inline style
 * attributes. A nonce-based policy would force every page to be dynamic, so
 * this documented allow-list keeps static pages working. Everything else is
 * locked down: no plugins, no cross-origin connections, and only the Google
 * Fonts origins used by globals.css. Frames are limited to the Google Drive
 * preview player used by the landing page demo modal.
 */
export function buildContentSecurityPolicy(
  options: SecurityHeaderOptions = {},
): string {
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV;
  const appUrl = options.appUrl ?? process.env.APP_URL ?? "";
  const isDev = nodeEnv !== "production";

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob:",
    "media-src 'self' data: blob:",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "frame-src https://drive.google.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ];

  if (!isDev && appUrl.startsWith("https://")) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

export function buildSecurityHeaders(
  options: SecurityHeaderOptions = {},
): Record<string, string> {
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV;
  const headers: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(self), geolocation=()",
    "Content-Security-Policy": buildContentSecurityPolicy(options),
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
  if (nodeEnv === "production") {
    headers["Strict-Transport-Security"] =
      "max-age=63072000; includeSubDomains; preload";
  }
  return headers;
}
