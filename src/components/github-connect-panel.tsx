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
        <div className="rounded-lg border border-neutral-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-neutral-900">
                {connection.demo
                  ? "GitHub demo mode connected"
                  : `Connected as ${connection.githubLogin ?? "GitHub user"}`}
              </p>
              <p className="mt-1 text-xs text-neutral-600">
                {connection.demo
                  ? "Demo repositories and simulated activity are clearly labelled. No live GitHub call is made."
                  : `Scopes: ${connection.scopes.join(", ") || "read:user"}`}
              </p>
            </div>
            <button
              type="button"
              disabled={pending !== null}
              onClick={disconnect}
              className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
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
              className="inline-block rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white"
            >
              Connect GitHub
            </a>
          ) : (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-medium">GitHub OAuth is not configured yet.</p>
              <p className="mt-1">
                Add these to <code>.env.local</code>, then restart{" "}
                <code>npm run dev</code>:
              </p>
              <pre className="mt-2 overflow-x-auto rounded bg-white p-2 text-xs">
                {`GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret`}
              </pre>
              <p className="mt-2">
                In the GitHub OAuth App, set the Authorization callback URL to:
              </p>
              <code className="mt-1 block break-all rounded bg-white px-2 py-1 text-xs">
                {callbackUrl}
              </code>
            </div>
          )}
          <div>
            <button
              type="button"
              disabled={pending !== null}
              onClick={enableDemo}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-60"
            >
              {pending === "demo"
                ? "Enabling demo mode..."
                : "Use clearly labelled GitHub demo mode"}
            </button>
          </div>
        </div>
      )}
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
