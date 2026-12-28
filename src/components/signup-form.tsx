"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import BrandingFields from "@/components/branding-fields";
import GoogleIcon from "@/components/google-icon";
import { PublicCard } from "@/components/public-shell";
import { Alert, buttonPrimary } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { DEFAULT_ACCENT_COLOR } from "@/lib/branding";
import { AMBASSADOR_PRIVACY_NOTICE } from "@/lib/consent";

/**
 * Account creation. Without an invitation this creates a DevRel
 * organisation workspace; with an invitation it accepts the ambassador
 * invite and opens the ambassador workspace instead.
 */
export default function SignupForm({
  inviteToken,
  nextPath = null,
  googleEnabled,
}: {
  inviteToken: string | null;
  nextPath?: string | null;
  googleEnabled: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organisationName, setOrganisationName] = useState("");
  const [seedDemoData, setSeedDemoData] = useState(false);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [accentColor, setAccentColor] = useState(DEFAULT_ACCENT_COLOR);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  const invited = inviteToken !== null;
  const joiningTeam = !invited && nextPath !== null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);

    try {
      const { error: signUpError } = await authClient.signUp.email({
        name,
        email,
        password,
        callbackURL: invited
          ? `/invite/${encodeURIComponent(inviteToken)}`
          : nextPath ?? "/app",
      });
      if (signUpError) {
        submittingRef.current = false;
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

      if (nextPath) {
        // Team invitation: the account joins an existing organisation on the
        // next page instead of creating a new workspace here.
        router.push(nextPath);
        router.refresh();
        return;
      }

      const response = await fetch("/api/organisations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: organisationName,
          seedDemoData,
          ...(logoDataUrl ? { logoDataUrl } : {}),
          ...(accentColor && accentColor !== DEFAULT_ACCENT_COLOR
            ? { accentColor }
            : {}),
        }),
      });
      if (!response.ok) {
        // The account exists; the overview page offers organisation creation.
        router.push("/app");
        router.refresh();
        return;
      }

      router.push("/app");
      router.refresh();
    } catch {
      submittingRef.current = false;
      setPending(false);
      setError(
        "Could not create your account. Check your connection and try again.",
      );
    }
  }

  async function handleGoogle() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const { error: socialError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: invited
          ? `/invite/${encodeURIComponent(inviteToken)}`
          : nextPath ?? "/app",
      });
      if (socialError) {
        submittingRef.current = false;
        setPending(false);
        setError(socialError.message ?? "Could not start Google sign-up.");
      }
    } catch {
      submittingRef.current = false;
      setPending(false);
      setError("Could not start Google sign-up. Try again.");
    }
  }

  const inputClass =
    "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:bg-(--ds-neutral-bg) disabled:text-ink-muted";

  return (
    <PublicCard>
      <h1 className="[font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
        {invited || joiningTeam ? "Create your account" : "Create your workspace"}
      </h1>
      <p className="mt-1 text-sm text-ink-muted">
        {invited
          ? "You are joining as an ambassador through a programme invitation."
          : joiningTeam
            ? "Create your BuildTrail account to accept your team invitation."
            : "One BuildTrail account for your DevRel team, with the Ambassador Intelligence Hub inside."}
      </p>
      {googleEnabled ? (
        <>
          <button
            type="button"
            onClick={handleGoogle}
            disabled={pending}
            className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60"
          >
            <GoogleIcon />
            Continue with Google
          </button>
          <div className="mt-5 flex items-center gap-3 text-xs text-ink-muted">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      ) : null}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-semibold text-ink">
            Your name
          </label>
          <input
            id="name"
            type="text"
            required
            minLength={2}
            autoComplete="name"
            aria-describedby={error ? "signup-error" : undefined}
            aria-invalid={error ? true : undefined}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-semibold text-ink"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            aria-describedby={error ? "signup-error" : undefined}
            aria-invalid={error ? true : undefined}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-semibold text-ink"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            aria-describedby={error ? "signup-error" : undefined}
            aria-invalid={error ? true : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
          <p className="mt-1 text-xs text-ink-muted">At least 8 characters.</p>
        </div>
        {invited ? (
          <div className="space-y-2 rounded-xl border border-border bg-surface-muted p-3">
            <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
              Privacy notice
            </p>
            <p className="text-sm text-ink-muted">
              {AMBASSADOR_PRIVACY_NOTICE}
            </p>
            <label className="flex items-start gap-2 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(event) =>
                  setConsentAccepted(event.target.checked)
                }
                className="mt-0.5 size-4 accent-brand"
              />
              <span>
                I have read the privacy notice and agree to my details being
                used to manage the ambassador programme.
              </span>
            </label>
          </div>
        ) : joiningTeam ? null : (
          <div>
            <label
              htmlFor="organisation"
              className="block text-sm font-semibold text-ink"
            >
              Organisation name
            </label>
            <input
              id="organisation"
              type="text"
              required
              minLength={2}
              aria-describedby={error ? "signup-error" : undefined}
              aria-invalid={error ? true : undefined}
              value={organisationName}
              onChange={(event) => setOrganisationName(event.target.value)}
              className={inputClass}
            />
            <label className="mt-4 flex min-h-11 items-start gap-2 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={seedDemoData}
                onChange={(event) => setSeedDemoData(event.target.checked)}
                disabled={pending}
                className="mt-0.5 size-4 accent-brand"
              />
              <span>
                Include demo data
                <span className="mt-0.5 block text-xs text-ink-muted">
                  Adds sample campaigns, events, ambassadors and developers so
                  you can explore the workspace immediately.
                </span>
              </span>
            </label>
            <div className="mt-4">
              <BrandingFields
                logoDataUrl={logoDataUrl}
                accentColor={accentColor}
                onLogoChange={setLogoDataUrl}
                onAccentChange={setAccentColor}
                disabled={pending}
              />
            </div>
          </div>
        )}
        {error ? (
          <Alert tone="danger" id="signup-error">
            {error}
          </Alert>
        ) : null}
        <button
          type="submit"
          disabled={pending || (invited && !consentAccepted)}
          className={`${buttonPrimary} w-full`}
        >
          {pending
            ? seedDemoData
              ? "Creating workspace and demo data..."
              : "Creating account..."
            : invited
              ? "Create account and join"
              : joiningTeam
                ? "Create account"
                : "Create workspace"}
        </button>
      </form>
      <p className="mt-5 text-sm text-ink-muted">
        Already have an account?{" "}
        <Link
          href={
            nextPath
              ? `/login?next=${encodeURIComponent(nextPath)}`
              : "/login"
          }
          className="font-semibold text-(--accent-1) underline decoration-border underline-offset-2 hover:decoration-brand"
        >
          Sign in
        </Link>
      </p>
    </PublicCard>
  );
}
