"""HMAC-SHA256 signing helpers for the universal webhook contract."""

from __future__ import annotations

import hashlib
import hmac


def sign_webhook_payload(secret: str, timestamp: str, raw_body: str) -> str:
    """Sign a webhook body exactly like the platform expects.

    The signature is ``sha256=<HMAC-SHA256(secret, "<timestamp>.<rawBody>")>``.
    """
    message = f"{timestamp}.{raw_body}".encode("utf-8")
    digest = hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()
    return f"sha256={digest}"


def verify_webhook_signature(
    secret: str,
    timestamp: str,
    raw_body: str,
    signature: str,
) -> bool:
    """Verify a webhook signature with a constant-time comparison."""
    expected = sign_webhook_payload(secret, timestamp, raw_body)
    provided = signature if signature.startswith("sha256=") else f"sha256={signature}"
    return hmac.compare_digest(expected, provided)
