"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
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

  const loadRepositories = useCallback(async () => {
    setLoading(true);
    setError(null);
    const response = await fetch(
      `/api/github/repositories?organisationId=${organisationId}`,
    );
    setLoading(false);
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
  }, [organisationId]);

  useEffect(() => {
    void loadRepositories();
  }, [loadRepositories]);

  const linkedByGithubId = new Map(
    linkedRepositories.map((repo) => [repo.githubRepoId, repo]),
  );

  async function linkRepository(repo: GitHubRepository) {
    setPending(`link:${repo.id}`);
    setError(null);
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
    setPending(null);
    if (!response.ok) {
      const body = (await response
        .json()
        .catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Could not link the repository.");
      return;
    }
    router.refresh();
  }

  async function unlinkRepository(linked: LinkedRepository) {
    setPending(`unlink:${linked.id}`);
    setError(null);
    const response = await fetch(
      `/api/github/repositories/${linked.id}/link?organisationId=${organisationId}`,
      { method: "DELETE" },
    );
    setPending(null);
    if (!response.ok) {
      const body = (await response
        .json()
        .catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Could not unlink the repository.");
      return;
    }
    router.refresh();
  }

  async function syncRepository(linked: LinkedRepository) {
    setPending(`sync:${linked.id}`);
    setError(null);
    const response = await fetch(
      `/api/github/repositories/${linked.id}/sync`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId }),
      },
    );
    setPending(null);
    if (!response.ok) {
      const body = (await response
        .json()
        .catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Could not sync the repository.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {demo ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Demo mode: these sample repositories and their activity are clearly
          labelled simulated data.
        </p>
      ) : null}
      {participants.length > 0 ? (
        <div>
          <label
            htmlFor="github-participant"
            className="block text-xs font-medium text-neutral-700"
          >
            Link selected repositories to a developer (optional)
          </label>
          <select
            id="github-participant"
            value={participantId}
            onChange={(event) => setParticipantId(event.target.value)}
            className="mt-1 w-full max-w-sm rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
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
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-600">Loading repositories...</p>
      ) : repositories.length === 0 ? (
        <p className="text-sm text-neutral-600">
          No repositories available. Check the GitHub connection and scopes.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-100 rounded-lg border border-neutral-200">
          {repositories.map((repo) => {
            const linked = linkedByGithubId.get(repo.id);
            return (
              <li
                key={repo.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-neutral-900">
                    {repo.fullName}
                    {repo.isDemo ? (
                      <span className="ml-2 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-700">
                        Demo repository
                      </span>
                    ) : null}
                  </p>
                  {repo.description ? (
                    <p className="mt-0.5 text-xs text-neutral-600">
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
                        className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-60"
                      >
                        {pending === `sync:${linked.id}`
                          ? "Syncing..."
                          : "Sync activity"}
                      </button>
                      <button
                        type="button"
                        disabled={pending !== null}
                        onClick={() => unlinkRepository(linked)}
                        className="rounded-md border border-red-300 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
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
                      className="rounded-lg bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white disabled:opacity-60"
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
