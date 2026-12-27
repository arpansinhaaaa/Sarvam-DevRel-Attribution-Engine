# DevRel Attribution Engine Python SDK

Server-side Python SDK for the BuildTrail universal webhook. It signs every request with your integration secret, retries transient failures with exponential backoff, enforces a timeout, and keeps the same event id across retries so duplicate deliveries are idempotent.

It uses only the Python standard library, so there are no runtime dependencies.

## Install

From this repository:

```bash
pip install ./packages/sdk-python
```

Or copy the `devrel_attribution` folder into your project.

## Quick start

```python
import os
from devrel_attribution import DevRelClient, DevRelEvent

client = DevRelClient(
    endpoint="https://your-app.vercel.app",
    integration_id=os.environ["DEVREL_INTEGRATION_ID"],
    secret=os.environ["DEVREL_SECRET"],
    timeout_ms=5000,
    max_retries=2,
    environment="production",
)

result = client.send_event(
    DevRelEvent(
        event_name="first_api_call_succeeded",
        developer_id="00000000-0000-0000-0000-000000000010",
        metadata={"product": "sarvam-105b"},
    )
)
print(result.accepted, result.duplicates, result.rejected)
```

Send a batch with `client.send_events([...])`.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `endpoint` | required | Base URL of your BuildTrail deployment. |
| `integration_id` | required | Integration id shown on the integration setup page. |
| `secret` | required | Integration secret. Server-side only. Never ship this to a browser. |
| `timeout_ms` | `5000` | Per-request timeout in milliseconds. |
| `max_retries` | `2` | Retries after the first attempt. |
| `retry_base_delay_ms` | `250` | Base delay for exponential backoff. |
| `environment` | `production` | Default environment when an event does not set one. |

## Event fields

`DevRelEvent` accepts `event_name`, `event_id`, `developer_id`, `external_subject_id`, `project_id`, `ambassador_id`, `campaign_id`, `campaign_source_id`, `event_record_id`, `occurred_at`, `environment` and `metadata`.

`event_name` must be one of the canonical event names. `metadata` accepts at most 20 keys with string, number, boolean or null values.

## Signing

The SDK signs `"<timestamp>.<rawBody>"` with HMAC-SHA256 and sends:

- `x-devrel-timestamp`: unix timestamp in seconds
- `x-devrel-signature`: `sha256=<hex digest>`

You can verify incoming signatures with `verify_webhook_signature(secret, timestamp, raw_body, signature)`.

## Tests

```bash
cd packages/sdk-python
python -m unittest discover -s tests -v
```

## Errors

- `DevRelValidationError`: invalid event or client option before sending.
- `DevRelHttpError`: non-2xx response, with `status`, `body` and `retry_after_ms`.
- `DevRelNetworkError`: request could not reach the server.
- `DevRelTimeoutError`: request exceeded the configured timeout.
