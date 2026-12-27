"""Server-side Python SDK for the DevRel Attribution Engine universal webhook."""

from .client import DevRelClient, to_webhook_payload
from .errors import (
    DevRelError,
    DevRelHttpError,
    DevRelNetworkError,
    DevRelTimeoutError,
    DevRelValidationError,
)
from .signing import sign_webhook_payload, verify_webhook_signature
from .types import (
    CANONICAL_EVENT_NAMES,
    ENVIRONMENTS,
    DevRelEvent,
    RejectedEvent,
    SendResult,
)

__all__ = [
    "CANONICAL_EVENT_NAMES",
    "ENVIRONMENTS",
    "DevRelClient",
    "DevRelError",
    "DevRelEvent",
    "DevRelHttpError",
    "DevRelNetworkError",
    "DevRelTimeoutError",
    "DevRelValidationError",
    "RejectedEvent",
    "SendResult",
    "sign_webhook_payload",
    "to_webhook_payload",
    "verify_webhook_signature",
]

__version__ = "0.1.0"
