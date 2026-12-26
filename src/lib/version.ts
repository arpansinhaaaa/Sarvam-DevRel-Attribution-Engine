import packageJson from "../../package.json";

/**
 * Application version reported by the health endpoint. Prefers the npm
 * package version when the process was started through npm, then falls back
 * to package.json so production deployments report the same value.
 */
export const APP_VERSION: string =
  process.env.npm_package_version ?? packageJson.version;
