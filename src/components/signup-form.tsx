"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { AMBASSADOR_PRIVACY_NOTICE } from "@/lib/consent";

/**
 * Account creation. Without an invitation this creates a DevRel
 * organisation workspace; with an invitation it accepts the ambassador
 * invite and opens the ambassador workspace instead.
 */
export default function SignupForm({
  inviteToken,
}: {
  inviteToken: string | null;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organisationName, setOrganisationName] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const invited = inviteToken !== null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const { error: signUpError } = await authClient.signUp.email({
      name,
      email,
      password,
    });
    if (signUpError) {
      setPending(false);
      setError(signUpError.message ?? "Could not create your account.");
      return;
    }

    if (invited) {
      const response = await fetch("/api/ambassadors/invites/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: inviteToken, consentAccepted }),
      });
      setPending(false);
      if (!response.ok) {
        // The account exists. Send the user to the invite page so they can
        // see why the invitation failed and retry if it is still valid.
        router.push(`/invite/${encodeURIComponent(inviteToken)}`);
        router.refresh();
        return;
      }
      router.push("/ambassador");
      router.refresh();
      return;
    }

    const response = await fetch("/api/organisations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: organisationName }),
    });
    setPending(false);
    if (!response.ok) {
      // The account exists; the overview page offers organisation creation.
      router.push("/app");
      router.refresh();
      return;
    }

    router.push("/app");
    router.refresh();
  }

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-8 shadow-sm">
      <h1 className="text-xl font-semibold text-neutral-900">
        {invited ? "Create your account" : "Create your workspace"}
      </h1>
      <p className="mt-1 text-sm text-neutral-600">
        {invited
          ? "You are joining as an ambassador through a programme invitation."
          : "One account for your DevRel team, with the Ambassador Intelligence Hub inside."}
      </p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-neutral-700"
          >
            Your name
          </label>
          <input
            id="name"
            type="text"
            required
            minLength={2}
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
          />
        </div>
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-neutral-700"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-neutral-700"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
          />
        </div>
        {invited ? (
          <div className="space-y-2 rounded-md border border-neutral-200 bg-neutral-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Privacy notice
            </p>
            <p className="text-sm text-neutral-700">
              {AMBASSADOR_PRIVACY_NOTICE}
            </p>
            <label className="flex items-start gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(event) =>
                  setConsentAccepted(event.target.checked)
                }
                className="mt-0.5"
              />
              <span>
                I have read the privacy notice and agree to my details being
                used to manage the ambassador programme.
              </span>
            </label>
          </div>
        ) : (
          <div>
            <label
              htmlFor="organisation"
              className="block text-sm font-medium text-neutral-700"
            >
              Organisation name
            </label>
            <input
              id="organisation"
              type="text"
              required
              minLength={2}
              value={organisationName}
              onChange={(event) =>
                setOrganisationName(event.target.value)
              }
              className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
            />
          </div>
        )}
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending || (invited && !consentAccepted)}
          className="w-full rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {pending
            ? "Creating account..."
            : invited
              ? "Create account and join"
              : "Create workspace"}
        </button>
      </form>
      <p className="mt-4 text-sm text-neutral-600">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-neutral-900 underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
