"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export default function CreateOrganisationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/organisations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not create the organisation.");
        submittingRef.current = false;
        setPending(false);
        return;
      }
      router.refresh();
    } catch {
      setError(
        "Could not create the organisation. Check your connection and try again.",
      );
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="text-lg font-semibold text-neutral-900">
          Create your organisation
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          You become the organisation owner and can invite your DevRel team
          and ambassadors afterwards.
        </p>
      </div>
      <div>
        <label
          htmlFor="organisation-name"
          className="block text-sm font-medium text-neutral-700"
        >
          Organisation name
        </label>
        <input
          id="organisation-name"
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900"
        />
      </div>
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Creating..." : "Create organisation"}
      </button>
    </form>
  );
}
