"""Errors raised by the DevRel Attribution Engine Python SDK."""

from __future__ import annotations

from typing import Any, Optional


class DevRelError(Exception):
    """Base class for every SDK error."""


class DevRelValidationError(DevRelError):
    """Raised when an event or client option is invalid before sending."""


class DevRelNetworkError(DevRelError):
    """Raised when the request cannot reach the server."""


class DevRelTimeoutError(DevRelNetworkError):
    """Raised when the request exceeds the configured timeout."""

    def __init__(self, timeout_ms: int) -> None:
        super().__init__(f"Request timed out after {timeout_ms} ms.")
        self.timeout_ms = timeout_ms


class DevRelHttpError(DevRelError):
    """Raised when the server responds with a non-2xx status."""

    def __init__(
        self,
        status: int,
        body: Any,
        retry_after_ms: Optional[int] = None,
    ) -> None:
        super().__init__(f"Request failed with status {status}.")
        self.status = status
        self.body = body
        self.retry_after_ms = retry_after_ms
