"""Server-side client for the DevRel Attribution Engine universal webhook."""

from __future__ import annotations

import json
import math
import socket
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from typing import Any, Callable, Dict, List, Optional, Tuple

from .errors import (
    DevRelHttpError,
    DevRelNetworkError,
    DevRelTimeoutError,
    DevRelValidationError,
)
from .signing import sign_webhook_payload
from .types import (
    CANONICAL_EVENT_NAMES,
    ENVIRONMENTS,
    DevRelEvent,
    EventMetadata,
    RejectedEvent,
    SendResult,
)

DEFAULT_TIMEOUT_MS = 5000
DEFAULT_MAX_RETRIES = 2
DEFAULT_RETRY_BASE_DELAY_MS = 250
MAX_METADATA_KEYS = 20

# A transport takes (url, headers, body, timeout_ms) and returns
# (status, headers, text). It raises DevRelTimeoutError or DevRelNetworkError
# when the request cannot complete.
Transport = Callable[
    [str, Dict[str, str], str, int],
    Tuple[int, Dict[str, str], str],
]


def _is_retryable_status(status: int) -> bool:
    return status == 429 or status >= 500


def _normalize_occurred_at(value: Optional[Any], now: datetime) -> str:
    if value is None:
        moment = now
    elif isinstance(value, datetime):
        moment = value
    elif isinstance(value, str):
        try:
            moment = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError as error:
            raise DevRelValidationError(
                "occurred_at must be a valid ISO 8601 date."
            ) from error
    else:
        raise DevRelValidationError(
            "occurred_at must be an ISO 8601 string or a datetime."
        )
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    return moment.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def _validate_metadata(metadata: Optional[EventMetadata]) -> EventMetadata:
    if metadata is None:
        return {}
    if not isinstance(metadata, dict):
        raise DevRelValidationError("metadata must be a dict.")
    if len(metadata) > MAX_METADATA_KEYS:
        raise DevRelValidationError(
            f"metadata may contain at most {MAX_METADATA_KEYS} keys."
        )
    cleaned: EventMetadata = {}
    for key, value in metadata.items():
        if not isinstance(key, str) or not key:
            raise DevRelValidationError("metadata keys must be non-empty strings.")
        if value is None or isinstance(value, (str, bool)):
            cleaned[key] = value
        elif isinstance(value, (int, float)) and not isinstance(value, bool):
            if isinstance(value, float) and not math.isfinite(value):
                raise DevRelValidationError(
                    f"metadata.{key} must be a finite number."
                )
            cleaned[key] = value
        else:
            raise DevRelValidationError(
                f"metadata.{key} must be a string, number, boolean or null."
            )
    return cleaned


def to_webhook_payload(
    event: DevRelEvent,
    *,
    environment: str = "production",
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Convert a developer-friendly event into the snake_case webhook payload.

    The event id is generated once here so retries reuse the same id and the
    platform can deduplicate them.
    """
    if event.event_name not in CANONICAL_EVENT_NAMES:
        raise DevRelValidationError(f"Unknown event name: {event.event_name}.")
    resolved_environment = event.environment or environment
    if resolved_environment not in ENVIRONMENTS:
        raise DevRelValidationError(
            f"Unknown environment: {resolved_environment}."
        )
    moment = now or datetime.now(timezone.utc)
    payload: Dict[str, Any] = {
        "event_id": (event.event_id or "").strip() or str(uuid.uuid4()),
        "event_name": event.event_name,
        "occurred_at": _normalize_occurred_at(event.occurred_at, moment),
        "environment": resolved_environment,
        "metadata": _validate_metadata(event.metadata),
    }
    optional_fields = {
        "developer_id": event.developer_id,
        "external_subject_id": event.external_subject_id,
        "project_id": event.project_id,
        "ambassador_id": event.ambassador_id,
        "campaign_id": event.campaign_id,
        "campaign_source_id": event.campaign_source_id,
        "event_record_id": event.event_record_id,
    }
    for key, value in optional_fields.items():
        if value:
            payload[key] = value
    return payload


def _urllib_transport(
    url: str,
    headers: Dict[str, str],
    body: str,
    timeout_ms: int,
) -> Tuple[int, Dict[str, str], str]:
    request = urllib.request.Request(
        url,
        data=body.encode("utf-8"),
        headers=headers,
        method="POST",
    )
    timeout_seconds = max(timeout_ms, 1) / 1000
    try:
        with urllib.request.urlopen(request, timeout=timeout_seconds) as response:
            text = response.read().decode("utf-8", errors="replace")
            return response.status, dict(response.headers.items()), text
    except urllib.error.HTTPError as error:
        text = error.read().decode("utf-8", errors="replace")
        return error.code, dict(error.headers.items()), text
    except (socket.timeout, TimeoutError) as error:
        raise DevRelTimeoutError(timeout_ms) from error
    except urllib.error.URLError as error:
        if isinstance(error.reason, (socket.timeout, TimeoutError)):
            raise DevRelTimeoutError(timeout_ms) from error
        raise DevRelNetworkError(str(error.reason)) from error
    except OSError as error:
        raise DevRelNetworkError(str(error)) from error


class DevRelClient:
    """Server-side client for the DevRel Attribution Engine universal webhook.

    It signs every request with the integration secret, retries transient
    failures with exponential backoff, and keeps the same event id across
    retries so duplicate deliveries are idempotent.
    """

    def __init__(
        self,
        *,
        endpoint: str,
        integration_id: str,
        secret: str,
        timeout_ms: int = DEFAULT_TIMEOUT_MS,
        max_retries: int = DEFAULT_MAX_RETRIES,
        retry_base_delay_ms: int = DEFAULT_RETRY_BASE_DELAY_MS,
        environment: str = "production",
        transport: Optional[Transport] = None,
        now: Optional[Callable[[], datetime]] = None,
        sleep: Optional[Callable[[float], None]] = None,
    ) -> None:
        if not endpoint or not endpoint.strip():
            raise DevRelValidationError("endpoint is required.")
        if not integration_id or not integration_id.strip():
            raise DevRelValidationError("integration_id is required.")
        if not secret or not secret.strip():
            raise DevRelValidationError("secret is required.")
        if environment not in ENVIRONMENTS:
            raise DevRelValidationError(f"Unknown environment: {environment}.")
        self.endpoint = endpoint.rstrip("/")
        self.integration_id = integration_id
        self.secret = secret
        self.timeout_ms = timeout_ms
        self.max_retries = max_retries
        self.retry_base_delay_ms = retry_base_delay_ms
        self.environment = environment
        self._transport = transport or _urllib_transport
        self._now = now or (lambda: datetime.now(timezone.utc))
        self._sleep = sleep or time.sleep

    @property
    def webhook_url(self) -> str:
        return f"{self.endpoint}/api/integrations/{self.integration_id}/events"

    def send_event(self, event: DevRelEvent) -> SendResult:
        return self.send_events([event])

    def send_events(self, events: List[DevRelEvent]) -> SendResult:
        if not events:
            raise DevRelValidationError("At least one event is required.")
        moment = self._now()
        payloads = [
            to_webhook_payload(event, environment=self.environment, now=moment)
            for event in events
        ]
        raw_body = json.dumps({"events": payloads}, separators=(",", ":"))
        return self._post(raw_body)

    def _post(self, raw_body: str) -> SendResult:
        last_error: Optional[Exception] = None
        for attempt in range(self.max_retries + 1):
            try:
                return self._post_once(raw_body)
            except Exception as error:  # noqa: BLE001 - re-raised below
                last_error = error
                retryable = isinstance(
                    error, (DevRelTimeoutError, DevRelNetworkError)
                ) or (
                    isinstance(error, DevRelHttpError)
                    and _is_retryable_status(error.status)
                )
                if not retryable or attempt == self.max_retries:
                    raise
                self._sleep(self._retry_delay_seconds(attempt, error))
        assert last_error is not None
        raise last_error

    def _retry_delay_seconds(self, attempt: int, error: Exception) -> float:
        if isinstance(error, DevRelHttpError) and error.retry_after_ms is not None:
            if error.retry_after_ms >= 0:
                return error.retry_after_ms / 1000
        return (self.retry_base_delay_ms * (2**attempt)) / 1000

    def _post_once(self, raw_body: str) -> SendResult:
        timestamp = str(int(self._now().timestamp()))
        signature = sign_webhook_payload(self.secret, timestamp, raw_body)
        headers = {
            "Content-Type": "application/json",
            "x-devrel-timestamp": timestamp,
            "x-devrel-signature": signature,
        }
        status, response_headers, text = self._transport(
            self.webhook_url, headers, raw_body, self.timeout_ms
        )

        parsed: Any = None
        if text:
            try:
                parsed = json.loads(text)
            except ValueError:
                parsed = text

        if not 200 <= status < 300:
            retry_after_ms: Optional[int] = None
            retry_after = _header(response_headers, "retry-after")
            if retry_after is not None:
                try:
                    retry_after_ms = int(float(retry_after) * 1000)
                except ValueError:
                    retry_after_ms = None
            raise DevRelHttpError(status, parsed, retry_after_ms)

        result = parsed if isinstance(parsed, dict) else {}
        rejected_raw = result.get("rejected")
        rejected: List[RejectedEvent] = []
        if isinstance(rejected_raw, list):
            for item in rejected_raw:
                if isinstance(item, dict):
                    rejected.append(
                        RejectedEvent(
                            event_id=str(item.get("eventId", "")),
                            reason=str(item.get("reason", "")),
                        )
                    )
        return SendResult(
            accepted=int(result.get("accepted", 0) or 0),
            duplicates=int(result.get("duplicates", 0) or 0),
            rejected=rejected,
        )


def _header(headers: Dict[str, str], name: str) -> Optional[str]:
    target = name.lower()
    for key, value in headers.items():
        if key.lower() == target:
            return value
    return None
