# @devrel-attribution/sdk

Server-side TypeScript SDK for the DevRel Attribution Engine universal webhook.

It signs every request with your integration secret, retries transient failures with exponential backoff, and keeps the same event id across retries so duplicate deliveries are idempotent.

> **Server-side only.** The SDK signs requests with an integration secret. Never import it in browser code or expose the secret to a client bundle.

## Build and checks

The package is local to this repository.

```bash
cd packages/sdk
npm run check
```

`check` runs typecheck, the unit tests and the build. The build emits `dist/index.js` and `dist/index.d.ts`.

| Script | What it does |
| --- | --- |
| `npm run typecheck` | Type-check without emitting files |
| `npm run test` | Run the Vitest suite in `test/` |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run build` | Compile `src/` to `dist/` |
| `npm run check` | Typecheck, test and build |

## Quick start

```ts
import { DevRelClient } from "@devrel-attribution/sdk";

const client = new DevRelClient({
  endpoint: "https://your-app.vercel.app",
  integrationId: process.env.DEVREL_INTEGRATION_ID!,
  secret: process.env.DEVREL_SECRET!,
  timeoutMs: 5000,
  maxRetries: 2,
  environment: "production",
});

const result = await client.sendEvent({
  eventName: "developer_account_created",
  developerId: "00000000-0000-0000-0000-000000000010",
  metadata: { product: "sarvam-105b" },
});

console.log(result.accepted, result.duplicates, result.rejected);
```

Send a batch with `sendEvents([...])`.

## Event input

| Field | Type | Notes |
| --- | --- | --- |
| `eventName` | `CanonicalEventName` | Required. Must be in the canonical event list. |
| `eventId` | `string` | Optional. Generated once per event if omitted. Reused on retries. |
| `developerId` | `string` | Participant UUID in the organisation. |
| `externalSubjectId` | `string` | Company-specific developer account id. |
| `projectId` | `string` | Project identifier. |
| `ambassadorId` | `string` | Ambassador UUID. |
| `campaignId` | `string` | Campaign UUID. |
| `campaignSourceId` | `string` | Campaign source UUID. |
| `eventRecordId` | `string` | Event record UUID. |
| `occurredAt` | `Date \| string` | Defaults to now. Must be a valid date. |
| `environment` | `production \| staging \| development \| demo` | Defaults to the client environment. |
| `metadata` | `Record<string, string \| number \| boolean \| null>` | At most 20 keys. Only allow-listed keys are accepted by the platform. |

Canonical event names:

`developer_account_created`, `api_key_created`, `first_api_call_succeeded`, `api_call_succeeded`, `api_call_failed`, `repeated_api_usage`, `developer_onboarding_started`, `developer_onboarding_completed`, `project_created`, `github_repository_linked`, `github_commit_observed`, `github_pull_request_observed`, `github_release_observed`, `project_submitted`, `project_verified`, `contribution_made`, `developer_returned`, `landing_page_visit`, `registration_completed`.

## Retry, timeout and idempotency

- Each request has a timeout (`timeoutMs`, default 5000). A timed-out request throws `DevRelTimeoutError`.
- Network errors, timeouts, `429` and `5xx` responses are retried up to `maxRetries` times (default 2) with exponential backoff starting at `retryBaseDelayMs` (default 250).
- `Retry-After` is respected when the server sends it.
- `4xx` responses other than `429` are not retried.
- The event id is generated once before the retry loop, so retries and duplicate sends are deduplicated by the platform.

## Error handling

```ts
import {
  DevRelHttpError,
  DevRelNetworkError,
  DevRelTimeoutError,
  DevRelValidationError,
} from "@devrel-attribution/sdk";

try {
  await client.sendEvent({ eventName: "api_key_created" });
} catch (error) {
  if (error instanceof DevRelValidationError) {
    // Bad input, nothing was sent.
  } else if (error instanceof DevRelHttpError) {
    // error.status, error.body
  } else if (error instanceof DevRelTimeoutError) {
    // Request timed out after error.timeoutMs.
  } else if (error instanceof DevRelNetworkError) {
    // Network failure.
  }
}
```

## Signing helpers

`signWebhookPayload(secret, timestamp, rawBody)` and `verifyWebhookSignature({ secret, timestamp, rawBody, signature })` are exported for testing or for building a compatible receiver.

## Example app

`examples/send-events.mjs` sends a small developer journey.

```bash
cd packages/sdk && npm run build
cd ../..
DEVREL_ENDPOINT=http://localhost:3000 \
DEVREL_INTEGRATION_ID=<integration uuid> \
DEVREL_SECRET=<integration secret> \
node packages/sdk/examples/send-events.mjs
```

Create the integration in `/app/integrations`, enable the event names you plan to send, and copy the secret shown once at creation.

## Webhook contract

The SDK posts to `POST {endpoint}/api/integrations/{integrationId}/events` with:

- `Content-Type: application/json`
- `x-devrel-timestamp`: unix seconds
- `x-devrel-signature`: `sha256=<HMAC-SHA256(secret, `${timestamp}.${rawBody}`)>`

The body is `{ "events": [ ... ] }` in snake_case. The platform returns `202` with `{ accepted, duplicates, rejected }`.

## Publishing

The package is configured for public npm publishing:

- `publishConfig.access` is `public` and the registry is `https://registry.npmjs.org/`.
- `prepublishOnly` runs `npm run check`, so a broken build or failing test blocks the publish.
- `files` includes `dist`, `README.md` and `CHANGELOG.md`.

Before the first public release:

1. Choose a license and update the `license` field in `package.json`. It is currently `UNLICENSED`.
2. Log in with `npm login`.
3. Run `npm publish` from `packages/sdk`.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).
