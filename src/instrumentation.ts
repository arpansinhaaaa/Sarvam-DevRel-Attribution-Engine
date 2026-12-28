/**
 * Runs once when a Next.js server instance starts. Validates the production
 * environment so a misconfigured deploy fails fast instead of serving broken
 * auth callbacks or weak fallback secrets. Skipped during builds, in tests and
 * on the Edge runtime.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return;
  }
  const { validateProductionEnv } = await import("@/lib/env");
  validateProductionEnv();
}

/**
 * Logs unhandled server errors with the request id set by the middleware so
 * they can be correlated with the response header and client error reports.
 */
export async function onRequestError(
  error: unknown,
  request: Readonly<{
    path: string;
    method: string;
    headers: NodeJS.Dict<string | string[]>;
  }>,
  context: Readonly<{
    routerKind: string;
    routePath: string;
    routeType: string;
  }>,
) {
  const { captureException } = await import("@/lib/error-tracking");
  const { REQUEST_ID_HEADER } = await import("@/lib/request-id");
  const header = request.headers[REQUEST_ID_HEADER];
  const requestId = Array.isArray(header) ? header[0] : header;
  captureException(error, {
    route: `${request.method} ${context.routePath}`,
    requestId,
    path: request.path,
    routeType: context.routeType,
    routerKind: context.routerKind,
  });
}
