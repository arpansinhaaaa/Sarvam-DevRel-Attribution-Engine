import Link from "next/link";
import { PublicCard, PublicShell } from "@/components/public-shell";
import { buttonPrimary, buttonSecondary } from "@/components/ui";

export default function NotFound() {
  return (
    <PublicShell footer="BuildTrail · Evidence-backed developer programme analytics">
      <PublicCard>
        <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          404
        </p>
        <h1 className="mt-2 [font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          The page you are looking for does not exist or you do not have access
          to it.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/app" className={buttonPrimary}>
            Go to workspace
          </Link>
          <Link href="/" className={buttonSecondary}>
            Back to home
          </Link>
        </div>
      </PublicCard>
    </PublicShell>
  );
}
