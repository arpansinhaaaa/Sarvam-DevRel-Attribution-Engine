"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export default function GitHubConnectPanel({
  organisationId,
  configured,
  connection,
  callbackUrl,
}: {
  organisationId: string;
  configured: boolean;
  connection: {
    demo: boolean;
    githubLogin: string | null;
    scopes: string[];
  } | null;
  callbackUrl: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const actionRef = useRef(false);

  async function enableDemo() {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending("demo");
    setError(null);
    try {
      const response = await fetch("/api/github/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not enable GitHub demo mode.");
        return;
      }
      router.refresh();
    } catch {
      setError(
        "Could not enable GitHub demo mode. Check your connection and try again.",
      );
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  async function disconnect() {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending("disconnect");
    setError(null);
    try {
      const response = await fetch("/api/integrations/github/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not disconnect GitHub.");
        return;
      }
      router.refresh();
    } catch {
      setError(
        "Could not disconnect GitHub. Check your connection and try again.",
      );
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      {connection ? (
        <div className="rounded-lg border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-ink">
                {connection.demo
                  ? "GitHub demo mode connected"
                  : `Connected as ${connection.githubLogin ?? "GitHub user"}`}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {connection.demo
                  ? "Demo repositories and simulated activity are clearly labelled. No live GitHub call is made."
                  : `Scopes: ${connection.scopes.join(", ") || "read:user"}`}
              </p>
            </div>
            <button
              type="button"
              disabled={pending !== null}
              onClick={disconnect}
              className="min-h-11 rounded-md border border-error/30 px-3 py-1.5 text-sm font-medium text-error hover:bg-error-bg disabled:opacity-60"
            >
              {pending === "disconnect" ? "Disconnecting..." : "Disconnect"}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {configured ? (
            <a
              href={`/api/integrations/github/connect?organisationId=${organisationId}`}
              className="inline-flex min-h-11 items-center rounded-lg bg-brand px-3 py-2 text-sm font-medium text-on-brand"
            >
              Connect GitHub
            </a>
          ) : (
            <div className="rounded-md border border-warning/25 bg-warning-bg p-4 text-sm text-warning">
              <p className="font-medium">GitHub OAuth is not configured yet.</p>
              <p className="mt-1">
                Add these to <code>.env.local</code>, then restart{" "}
                <code>npm run dev</code>:
              </p>
              <pre className="mt-2 overflow-x-auto rounded bg-surface p-2 text-xs">
                {`GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret`}
              </pre>
              <p className="mt-2">
                In the GitHub OAuth App, set the Authorization callback URL to:
              </p>
              <code className="mt-1 block break-all rounded bg-surface px-2 py-1 text-xs">
                {callbackUrl}
              </code>
            </div>
          )}
          <div>
            <button
              type="button"
              disabled={pending !== null}
              onClick={enableDemo}
              className="min-h-11 rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-page disabled:opacity-60"
            >
              {pending === "demo"
                ? "Enabling demo mode..."
                : "Use clearly labelled GitHub demo mode"}
            </button>
          </div>
        </div>
      )}
      {error ? (
        <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
