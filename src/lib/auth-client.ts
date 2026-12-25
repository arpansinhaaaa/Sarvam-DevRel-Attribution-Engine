import { createAuthClient } from "better-auth/react";

/**
 * Browser-side auth client. The base URL is inferred from the current
 * origin, so no configuration is required in development or production.
 */
export const authClient = createAuthClient();
