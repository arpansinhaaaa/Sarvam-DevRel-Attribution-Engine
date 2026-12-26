# Changelog

All notable changes to `@devrel-attribution/sdk` are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This package follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-27

### Added

- `DevRelClient` for the universal signed webhook with HMAC-SHA256 signing.
- `sendEvent` and `sendEvents` with a stable event id reused across retries.
- Exponential backoff retries for network errors, timeouts, `429` and `5xx` responses.
- `Retry-After` support and a configurable per-request timeout.
- `toWebhookPayload` to map camelCase event input to the snake_case wire format.
- `signWebhookPayload` and `verifyWebhookSignature` helpers.
- Typed errors: `DevRelValidationError`, `DevRelHttpError`, `DevRelTimeoutError`, `DevRelNetworkError`.
- Server-side guard that refuses to construct the client in browser code.
- Unit tests, a `check` script and publish configuration.

[Unreleased]: https://github.com/arpansinhaaaa/Sarvam-DevRel-Attribution-Engine/compare/sdk-v0.1.0...HEAD
[0.1.0]: https://github.com/arpansinhaaaa/Sarvam-DevRel-Attribution-Engine/releases/tag/sdk-v0.1.0
