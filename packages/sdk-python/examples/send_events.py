"""Send a signed event to the DevRel Attribution Engine.

Usage:
    DEVREL_ENDPOINT=https://your-app.vercel.app \
    DEVREL_INTEGRATION_ID=... \
    DEVREL_SECRET=... \
    python examples/send_events.py
"""

from __future__ import annotations

import os

from devrel_attribution import DevRelClient, DevRelEvent


def main() -> None:
    client = DevRelClient(
        endpoint=os.environ["DEVREL_ENDPOINT"],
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
    print(
        f"accepted={result.accepted} duplicates={result.duplicates} "
        f"rejected={len(result.rejected)}"
    )


if __name__ == "__main__":
    main()
