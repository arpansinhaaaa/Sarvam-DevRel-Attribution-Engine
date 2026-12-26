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
