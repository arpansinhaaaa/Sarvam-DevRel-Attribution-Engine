"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GitHubRepository } from "@/lib/github";

type LinkedRepository = {
  id: string;
  githubRepoId: string;
  fullName: string;
  htmlUrl: string | null;
  isDemo: boolean;
  lastSyncedAt: Date | null;
  participantId: string | null;
};

export default function GitHubRepositoryPicker({
  organisationId,
  linkedRepositories,
  participants,
}: {
  organisationId: string;
  linkedRepositories: LinkedRepository[];
  participants: Array<{ id: string; displayName: string | null }>;
}) {
  const router = useRouter();
  const [repositories, setRepositories] = useState<GitHubRepository[]>([]);
  const [demo, setDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [participantId, setParticipantId] = useState("");
  const actionRef = useRef(false);

  const loadRepositories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/github/repositories?organisationId=${organisationId}`,
      );
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not load repositories.");
        return;
      }
      const body = (await response.json()) as {
        repositories: GitHubRepository[];
        demo: boolean;
      };
      setRepositories(body.repositories);
      setDemo(body.demo);
    } catch {
      setError(
        "Could not load repositories. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [organisationId]);

  useEffect(() => {
    void loadRepositories();
  }, [loadRepositories]);

  const linkedByGithubId = new Map(
    linkedRepositories.map((repo) => [repo.githubRepoId, repo]),
  );

  async function linkRepository(repo: GitHubRepository) {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending(`link:${repo.id}`);
    setError(null);
    try {
      const response = await fetch(
        `/api/github/repositories/${encodeURIComponent(repo.id)}/link`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organisationId,
            fullName: repo.fullName,
            ...(participantId ? { participantId } : {}),
          }),
        },
      );
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not link the repository.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not link the repository. Check your connection and try again.");
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  async function unlinkRepository(linked: LinkedRepository) {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending(`unlink:${linked.id}`);
    setError(null);
    try {
      const response = await fetch(
        `/api/github/repositories/${linked.id}/link?organisationId=${organisationId}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not unlink the repository.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not unlink the repository. Check your connection and try again.");
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  async function syncRepository(linked: LinkedRepository) {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending(`sync:${linked.id}`);
    setError(null);
    try {
      const response = await fetch(
        `/api/github/repositories/${linked.id}/sync`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ organisationId }),
        },
      );
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not sync the repository.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not sync the repository. Check your connection and try again.");
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      {demo ? (
        <p className="rounded-md border border-warning/25 bg-warning-bg px-3 py-2 text-sm text-warning">
          Demo mode: these sample repositories and their activity are clearly
          labelled simulated data.
        </p>
      ) : null}
      {participants.length > 0 ? (
        <div>
          <label
            htmlFor="github-participant"
            className="block text-xs font-medium text-ink"
          >
            Link selected repositories to a developer (optional)
          </label>
          <select
            id="github-participant"
            value={participantId}
            onChange={(event) => setParticipantId(event.target.value)}
            className="mt-1 w-full max-w-sm rounded-lg border border-border px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
          >
            <option value="">No developer link</option>
            {participants.map((participant) => (
              <option key={participant.id} value={participant.id}>
                {participant.displayName ?? "Unnamed participant"}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 rounded-md bg-error-bg px-3 py-2 text-sm text-error"
        >
          <span>{error}</span>
          {!loading ? (
            <button
              type="button"
              onClick={() => void loadRepositories()}
              className="rounded-md border border-error/30 bg-surface px-2 py-0.5 text-xs font-medium text-error hover:bg-error-bg"
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-ink-muted">Loading repositories...</p>
      ) : repositories.length === 0 ? (
        <p className="text-sm text-ink-muted">
          No repositories available. Check the GitHub connection and scopes.
        </p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-border">
          {repositories.map((repo) => {
            const linked = linkedByGithubId.get(repo.id);
            return (
              <li
                key={repo.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {repo.fullName}
                    {repo.isDemo ? (
                      <span className="ml-2 rounded border border-warning/25 bg-warning-bg px-1.5 py-0.5 text-[11px] text-warning">
                        Demo repository
                      </span>
                    ) : null}
                  </p>
                  {repo.description ? (
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {repo.description}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {linked ? (
                    <>
                      <button
                        type="button"
                        disabled={pending !== null}
                        onClick={() => syncRepository(linked)}
                        className="rounded-lg border border-border-strong px-2.5 py-1 text-xs font-medium text-ink hover:bg-page disabled:opacity-60"
                      >
                        {pending === `sync:${linked.id}`
                          ? "Syncing..."
                          : "Sync activity"}
                      </button>
                      <button
                        type="button"
                        disabled={pending !== null}
                        onClick={() => unlinkRepository(linked)}
                        className="rounded-md border border-error/30 px-2.5 py-1 text-xs font-medium text-error hover:bg-error-bg disabled:opacity-60"
                      >
                        {pending === `unlink:${linked.id}`
                          ? "Unlinking..."
                          : "Unlink"}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={pending !== null}
                      onClick={() => linkRepository(repo)}
                      className="rounded-lg bg-brand px-2.5 py-1 text-xs font-medium text-on-brand disabled:opacity-60"
                    >
                      {pending === `link:${repo.id}`
                        ? "Linking..."
                        : "Link repository"}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
