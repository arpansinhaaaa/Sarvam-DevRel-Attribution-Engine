import { redirect } from "next/navigation";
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
      <header className="border-b border-neutral-200 bg-white px-6 py-3">
        <span className="text-sm font-medium text-neutral-700">
          Ambassador workspace · DevRel Attribution Engine
        </span>
      </header>
      <main className="mx-auto max-w-2xl px-6 py-8">{children}</main>
    </div>
  );
}
