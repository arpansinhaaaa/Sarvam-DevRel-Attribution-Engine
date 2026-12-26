"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Icon } from "./ui-icons";
import { buttonSecondary, panelClass } from "./ui-styles";

export type TabItem = {
  id: string;
  label: ReactNode;
  content?: ReactNode;
  disabled?: boolean;
};

const tabBase =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:text-ink-muted";

export function Tabs({
  tabs,
  label,
  defaultTab,
  className = "",
}: {
  tabs: TabItem[];
  label: string;
  defaultTab?: string;
  className?: string;
}) {
  const baseId = useId().replace(/:/g, "");
  const firstEnabled =
    tabs.find((tab) => !tab.disabled)?.id ?? tabs[0]?.id ?? "";
  const [active, setActive] = useState(defaultTab ?? firstEnabled);
  const activeTab =
    tabs.find((tab) => tab.id === active && !tab.disabled) ??
    tabs.find((tab) => tab.id === firstEnabled);

  useEffect(() => {
    if (!tabs.some((tab) => tab.id === active && !tab.disabled)) {
      setActive(firstEnabled);
    }
  }, [tabs, active, firstEnabled]);

  function selectTab(id: string) {
    setActive(id);
    document.getElementById(`${baseId}-tab-${id}`)?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, tab: TabItem) {
    const enabled = tabs.filter((item) => !item.disabled);
    const index = enabled.findIndex((item) => item.id === tab.id);
    if (index < 0) return;
    let next: TabItem | undefined;
    if (event.key === "ArrowRight") {
      next = enabled[(index + 1) % enabled.length];
    } else if (event.key === "ArrowLeft") {
      next = enabled[(index - 1 + enabled.length) % enabled.length];
    } else if (event.key === "Home") {
      next = enabled[0];
    } else if (event.key === "End") {
      next = enabled[enabled.length - 1];
    }
    if (!next) return;
    event.preventDefault();
    selectTab(next.id);
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        className="flex flex-wrap gap-1 border-b border-border"
      >
        {tabs.map((tab) => {
          const selected = tab.id === activeTab?.id;
          return (
            <button
              key={tab.id}
              id={`${baseId}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => setActive(tab.id)}
              onKeyDown={(event) => onKeyDown(event, tab)}
              className={`${tabBase} ${
                selected
                  ? "border-brand text-indigo"
                  : "border-transparent text-ink-muted enabled:hover:bg-page"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {activeTab ? (
        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeTab.id}`}
          tabIndex={0}
          className="pt-3"
        >
          {activeTab.content}
        </div>
      ) : null}
    </div>
  );
}

export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    restoreRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (!element.open) element.showModal();
    return () => {
      if (element.open) element.close();
      restoreRef.current?.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`${panelClass} fixed inset-0 m-auto max-h-[min(90vh,720px)] w-[min(92vw,480px)] overflow-y-auto p-6 text-ink shadow-overlay backdrop:bg-ink/35`}
      aria-labelledby={titleId}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id={titleId} className="font-heading text-xl font-semibold">
          {title}
        </h2>
        <button
          type="button"
          className={buttonSecondary}
          onClick={onClose}
          aria-label="Close dialog"
        >
          <Icon name="error" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

const toastDismissClass =
  "inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-control text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus enabled:hover:bg-page";

export function Toast({
  message,
  onDismiss,
  tone = "success",
  duration = 3500,
}: {
  message: ReactNode;
  onDismiss?: () => void;
  tone?: "success" | "error" | "neutral";
  duration?: number;
}) {
  useEffect(() => {
    if (
      message === null ||
      message === undefined ||
      message === "" ||
      !onDismiss ||
      duration <= 0
    ) {
      return;
    }
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss, duration]);

  if (message === null || message === undefined || message === "") {
    return null;
  }

  const iconName =
    tone === "error" ? "error" : tone === "neutral" ? "info" : "check";
  const iconTone =
    tone === "error" ? "red" : tone === "neutral" ? "gray" : "green";

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-end sm:inset-x-auto sm:right-4">
      <div
        role="status"
        aria-live="polite"
        className={`${panelClass} pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-2 px-4 py-3 text-sm font-semibold shadow-overlay`}
      >
        <Icon name={iconName} size={18} tone={iconTone} />
        <span>{message}</span>
        {onDismiss ? (
          <button
            type="button"
            className={toastDismissClass}
            onClick={onDismiss}
            aria-label="Dismiss notification"
          >
            <Icon name="error" size={16} />
          </button>
        ) : null}
      </div>
    </div>
  );
}
