"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { buttonSecondary } from "./ui-styles";

export default function SignOutButton({
  labels,
}: {
  labels?: { signOut?: string };
} = {}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const label = labels?.signOut ?? "Sign out";

  async function handleSignOut() {
    setPending(true);
    try {
      await authClient.signOut({ disableRedirect: true });
      router.push("/login");
      router.refresh();
    } catch {
      // Keep the user on the current page so they can retry.
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={pending}
      className={buttonSecondary}
    >
      {pending ? `${label}...` : label}
    </button>
  );
}
