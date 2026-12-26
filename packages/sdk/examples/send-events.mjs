/**
 * Example: send a small developer journey to the DevRel Attribution Engine.
 *
 * Build the SDK first:
 *   cd packages/sdk && npm run build
 *
 * Then run this example from the repository root:
 *   DEVREL_ENDPOINT=http://localhost:3000 \
 *   DEVREL_INTEGRATION_ID=<integration uuid> \
 *   DEVREL_SECRET=<integration secret> \
 *   node packages/sdk/examples/send-events.mjs
 *
 * The secret is read from the environment and never hard-coded. This script
 * is server-side only; do not run it in a browser.
 */
import { DevRelClient } from "../dist/index.js";

const endpoint = process.env.DEVREL_ENDPOINT ?? "http://localhost:3000";
const integrationId = process.env.DEVREL_INTEGRATION_ID;
const secret = process.env.DEVREL_SECRET;
const developerId = process.env.DEVREL_DEVELOPER_ID;

if (!integrationId || !secret) {
  console.error(
    "Set DEVREL_INTEGRATION_ID and DEVREL_SECRET before running the example.",
  );
  process.exit(1);
}

const client = new DevRelClient({
  endpoint,
  integrationId,
  secret,
  environment: "demo",
  timeoutMs: 5000,
  maxRetries: 2,
});

const result = await client.sendEvents([
  {
    eventName: "developer_account_created",
    developerId,
    metadata: { product: "sarvam-105b" },
  },
  {
    eventName: "api_key_created",
    developerId,
    metadata: { product: "sarvam-105b" },
  },
  {
    eventName: "first_api_call_succeeded",
    developerId,
    metadata: { product: "sarvam-105b", endpoint_category: "chat" },
  },
]);

console.log("Accepted:", result.accepted);
console.log("Duplicates:", result.duplicates);
console.log("Rejected:", result.rejected);
