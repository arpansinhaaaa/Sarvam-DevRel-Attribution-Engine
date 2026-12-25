import SignupForm from "@/components/signup-form";

export const dynamic = "force-dynamic";

/**
 * Signup entry point. With ?invite=token the new account accepts an
 * ambassador invitation instead of creating an organisation.
 */
export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const { invite } = await searchParams;
  return (
    <SignupForm
      inviteToken={typeof invite === "string" ? invite : null}
    />
  );
}
