"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonSecondary } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { notificationLink } from "@/lib/notifications";

export type NotificationListItem = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  readAt: string | null;
  createdAt: string;
};

export default function NotificationsList({
  organisationId,
  role,
  notifications,
}: {
  organisationId: string;
  role: string;
  notifications: NotificationListItem[];
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unreadCount = notifications.filter((item) => !item.readAt).length;

  async function markRead(id: string) {
    setPendingId(id);
    setError(null);
    try {
      const response = await fetch(
        `/api/notifications/${id}?organisationId=${encodeURIComponent(organisationId)}`,
        { method: "PATCH" },
      );
      if (!response.ok) {
        setError("Could not mark the notification as read.");
        return;
      }
      router.refresh();
    } catch {
      setError(
        "Could not mark the notification as read. Check your connection and try again.",
      );
    } finally {
      setPendingId(null);
    }
  }

  async function markAllRead() {
    setMarkingAll(true);
    setError(null);
    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId }),
      });
      if (!response.ok) {
        setError("Could not mark all notifications as read.");
        return;
      }
      router.refresh();
    } catch {
      setError(
        "Could not mark all notifications as read. Check your connection and try again.",
      );
    } finally {
      setMarkingAll(false);
    }
  }

  if (notifications.length === 0) {
    return (
      <p className="text-sm text-ink-muted">
        No notifications yet. Event reviews, reports and weekly summaries will
        appear here.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p
          role="alert"
          className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
        >
          {error}
        </p>
      ) : null}
      {unreadCount > 0 ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={markingAll}
            className={buttonSecondary}
          >
            {markingAll ? "Marking..." : "Mark all read"}
          </button>
        </div>
      ) : null}
      <ul className="space-y-2">
        {notifications.map((item) => (
          <li
            key={item.id}
            className={`rounded-xl border p-4 ${
              item.readAt
                ? "border-border bg-surface"
                : "border-brand/30 bg-brand-soft"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  {!item.readAt ? (
                    <span
                      aria-label="Unread"
                      className="size-2 shrink-0 rounded-full bg-brand"
                    />
                  ) : null}
                  {item.title}
                </p>
                {item.body ? (
                  <p className="mt-1 text-sm text-ink-muted">{item.body}</p>
                ) : null}
                <p className="mt-2 text-xs text-ink-muted">
                  {formatDateTime(item.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <a
                  href={notificationLink(item.type, role)}
                  className="inline-flex min-h-11 items-center text-xs font-semibold text-(--accent-1) underline underline-offset-2"
                >
                  Open
                </a>
                {!item.readAt ? (
                  <button
                    type="button"
                    disabled={pendingId === item.id}
                    onClick={() => void markRead(item.id)}
                    className="min-h-11 rounded-lg border border-border-strong px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-60"
                  >
                    {pendingId === item.id ? "Marking..." : "Mark read"}
                  </button>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
