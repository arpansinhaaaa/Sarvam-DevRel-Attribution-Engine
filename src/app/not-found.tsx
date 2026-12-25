import Link from "next/link";
import { buttonPrimary, buttonSecondary } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-neutral-500">
        404
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-900">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm text-neutral-600">
        The page you are looking for does not exist or you do not have access
        to it.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/app" className={buttonPrimary}>
          Go to workspace
        </Link>
        <Link href="/" className={buttonSecondary}>
          Back to home
        </Link>
      </div>
    </main>
  );
}
