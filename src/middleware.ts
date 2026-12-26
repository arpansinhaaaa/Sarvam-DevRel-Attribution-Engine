import { NextResponse, type NextRequest } from "next/server";
import { REQUEST_ID_HEADER, getRequestId } from "@/lib/request-id";
import { buildSecurityHeaders } from "@/lib/security-headers";

/**
 * Routes that must never be stored in a shared or browser cache because they
 * contain private workspace data, auth state or invite tokens.
 */
const NO_STORE_PREFIXES = [
  "/app",
  "/ambassador",
  "/api",
  "/login",
  "/signup",
  "/invite",
  "/register",
];

/** Public QR images are safe to cache and are excluded from no-store. */
const PUBLIC_CACHE_PATHS = [/^\/api\/tracking\/[^/]+\/qr$/];

/**
 * Public assets that may be embedded or fetched from another origin, so they
 * are allowed to be read cross-origin. Everything else is same-origin only.
 */
const PUBLIC_CROSS_ORIGIN_PATHS = [
  /^\/api\/tracking\/[^/]+\/qr$/,
  /^\/opengraph-image$/,
  /^\/icon\.png$/,
];

/** Routes that must not be indexed by search engines. */
const NOINDEX_PREFIXES = [
  "/app",
  "/ambassador",
  "/api",
  "/login",
  "/signup",
  "/invite",
  "/register",
];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestId = getRequestId(request.headers);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(REQUEST_ID_HEADER, requestId);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set(REQUEST_ID_HEADER, requestId);

  // Security headers for every response.
  const securityHeaders = buildSecurityHeaders();
  for (const [key, value] of Object.entries(securityHeaders)) {
    response.headers.set(key, value);
  }
  if (PUBLIC_CROSS_ORIGIN_PATHS.some((pattern) => pattern.test(pathname))) {
    response.headers.set("Cross-Origin-Resource-Policy", "cross-origin");
  }

  const isPublicCache = PUBLIC_CACHE_PATHS.some((pattern) =>
    pattern.test(pathname),
  );
  if (matchesPrefix(pathname, NO_STORE_PREFIXES) && !isPublicCache) {
    response.headers.set("Cache-Control", "no-store, max-age=0");
  }
  if (matchesPrefix(pathname, NOINDEX_PREFIXES)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)",
  ],
};
