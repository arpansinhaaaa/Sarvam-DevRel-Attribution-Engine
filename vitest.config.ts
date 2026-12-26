import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The owner keeps tests/ local-only, so CI must not fail when no test
  // files are committed. Tests still run whenever they are present.
  test: {
    passWithNoTests: true,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
