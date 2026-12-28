"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui-icons";
import { notificationLink } from "@/lib/notifications";

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  readAt: string | null;
  createdAt: string;
};

export default function NotificationBell({
  organisationId,
  role,
  labels,
}: {
  organisationId: string;
  role: string;
  labels?: {
    notifications?: string;
    markAllRead?: string;
    noNotifications?: string;
    viewAllNotifications?: string;
  };
}) {
  const copy = {
    notifications: labels?.notifications ?? "Notifications",
    markAllRead: labels?.markAllRead ?? "Mark all read",
    noNotifications: labels?.noNotifications ?? "No notifications yet.",
    viewAllNotifications:
      labels?.viewAllNotifications ?? "View all notifications",
  };
  const pathname = usePathname();
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const refreshCount = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/notifications/unread-count?organisationId=${encodeURIComponent(organisationId)}`,
        { cache: "no-store" },
      );
      if (!response.ok) return;
      const body = (await response.json()) as { unreadCount?: number };
      setUnreadCount(body.unreadCount ?? 0);
    } catch {
      // Keep the last known count.
    }
  }, [organisationId]);

  useEffect(() => {
    void refreshCount();
  }, [refreshCount, pathname]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function loadRecent() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/notifications?organisationId=${encodeURIComponent(organisationId)}&pageSize=6`,
        { cache: "no-store" },
      );
      if (!response.ok) {
        setError("Could not load notifications.");
        return;
      }
      const body = (await response.json()) as {
        rows?: NotificationItem[];
        unreadCount?: number;
      };
      setItems(body.rows ?? []);
      setUnreadCount(body.unreadCount ?? 0);
    } catch {
      setError("Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) void loadRecent();
  }

  async function markRead(item: NotificationItem) {
    if (item.readAt) return;
    try {
      const response = await fetch(
        `/api/notifications/${item.id}?organisationId=${encodeURIComponent(organisationId)}`,
        { method: "PATCH" },
      );
      if (!response.ok) return;
      const body = (await response.json()) as { unreadCount?: number };
      setUnreadCount(body.unreadCount ?? 0);
      setItems((current) =>
        current.map((row) =>
          row.id === item.id
            ? { ...row, readAt: new Date().toISOString() }
            : row,
        ),
      );
    } catch {
      // Leave the item unread; the user can retry.
    }
  }

  async function markAllRead() {
    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId }),
      });
      if (!response.ok) return;
      setUnreadCount(0);
      setItems((current) =>
        current.map((row) => ({
          ...row,
          readAt: row.readAt ?? new Date().toISOString(),
        })),
      );
      router.refresh();
    } catch {
      // Leave the state unchanged.
    }
  }

  async function openItem(item: NotificationItem) {
    await markRead(item);
    setOpen(false);
    router.push(notificationLink(item.type, role));
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label={
          unreadCount > 0
            ? `${copy.notifications}, ${unreadCount} unread`
            : copy.notifications
        }
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        className="relative inline-flex size-11 items-center justify-center rounded-control border border-border-strong bg-surface text-ink-muted hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <Icon name="bell" size={20} />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-error px-1 text-[11px] leading-5 font-semibold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          id={panelId}
          role="region"
          aria-label={copy.notifications}
          className="fixed inset-x-3 top-[4.75rem] z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface p-3 shadow-overlay sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:max-h-none sm:w-[min(92vw,360px)] sm:overflow-visible"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">
              {copy.notifications}
            </p>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex min-h-11 items-center text-xs font-medium text-(--accent-1) underline underline-offset-2"
              >
                {copy.markAllRead}
              </button>
            ) : null}
          </div>
          {error ? (
            <p role="alert" className="mt-2 text-xs text-error">
              {error}
            </p>
          ) : null}
          {loading ? (
            <p className="mt-3 text-sm text-ink-muted">Loading...</p>
          ) : items.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">
              {copy.noNotifications}
            </p>
          ) : (
            <ul className="mt-2 space-y-1">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => void openItem(item)}
                    className="block min-h-11 w-full rounded-lg px-2 py-2 text-left hover:bg-surface-subtle"
                  >
                    <span className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${
                          item.readAt ? "bg-transparent" : "bg-brand"
                        }`}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-ink">
                          {item.title}
                        </span>
                        {item.body ? (
                          <span className="block text-xs text-ink-muted">
                            {item.body}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 border-t border-border pt-2">
            <Link
              href="/app/notifications"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-11 items-center text-xs font-semibold text-(--accent-1) underline underline-offset-2"
            >
              {copy.viewAllNotifications}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
