import Link from "next/link";
import { redirect } from "next/navigation";
import SignOutButton from "@/components/sign-out-button";
import { getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function AmbassadorLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const context = await getWorkspaceContextCached();
  if (!context) {
    redirect("/login");
  }
  if (!context.ambassador) {
    redirect("/app");
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-3">
        <div className="flex items-center gap-6">
          <span className="text-sm font-medium text-neutral-700">
            Ambassador workspace · DevRel Attribution Engine
          </span>
          <nav className="flex items-center gap-4 text-sm">
            <Link
              href="/ambassador"
              className="text-neutral-600 hover:text-neutral-900"
            >
              Home
            </Link>
            <Link
              href="/ambassador/events"
              className="text-neutral-600 hover:text-neutral-900"
            >
              Events
            </Link>
          </nav>
        </div>
        <SignOutButton />
      </header>
      <main className="mx-auto max-w-2xl px-6 py-8">{children}</main>
    </div>
  );
}
