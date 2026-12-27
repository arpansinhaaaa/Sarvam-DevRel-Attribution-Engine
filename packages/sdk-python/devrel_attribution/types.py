"""Types and constants shared by the DevRel Attribution Engine Python SDK."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Union

# Canonical event vocabulary. This mirrors the platform allow-list so the SDK
# rejects unknown event names before a request is sent.
CANONICAL_EVENT_NAMES = (
    "developer_account_created",
    "api_key_created",
    "first_api_call_succeeded",
    "api_call_succeeded",
    "api_call_failed",
    "repeated_api_usage",
    "developer_onboarding_started",
    "developer_onboarding_completed",
    "project_created",
    "github_repository_linked",
    "github_commit_observed",
    "github_pull_request_observed",
    "github_release_observed",
    "project_submitted",
    "project_verified",
    "contribution_made",
    "developer_returned",
    "landing_page_visit",
    "registration_completed",
)

ENVIRONMENTS = ("production", "staging", "development", "demo")

EventMetadataValue = Union[str, int, float, bool, None]
EventMetadata = Dict[str, EventMetadataValue]


@dataclass
class DevRelEvent:
    """Developer-friendly event input using snake_case field names."""

    event_name: str
    event_id: Optional[str] = None
    developer_id: Optional[str] = None
    external_subject_id: Optional[str] = None
    project_id: Optional[str] = None
    ambassador_id: Optional[str] = None
    campaign_id: Optional[str] = None
    campaign_source_id: Optional[str] = None
    event_record_id: Optional[str] = None
    occurred_at: Optional[str] = None
    environment: Optional[str] = None
    metadata: EventMetadata = field(default_factory=dict)


@dataclass
class RejectedEvent:
    event_id: str
    reason: str


@dataclass
class SendResult:
    accepted: int
    duplicates: int
    rejected: List[RejectedEvent] = field(default_factory=list)


def payload_to_dict(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Return a plain dict copy of a webhook payload."""
    return dict(payload)
