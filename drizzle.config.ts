import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Local secrets live in .env.local; .env is a fallback. dotenv does not
// override values already present, so the first load wins.
config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
