import Link from "next/link";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { checkReferralLink } from "@/lib/registration";
import { parseRef, parseWing, parseCombinedRef } from "@/lib/referral";

type SearchParams = Promise<{ ref?: string | string[]; wing?: string | string[] }>;

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const hasLinkParams = Boolean(params.ref || params.wing);

  // Current links are one combined "ref" param (see buildReferralUrl).
  // Anything already shared before that change is still the old separate
  // "ref"+"wing" pair, so that keeps working too rather than breaking
  // outstanding links the moment this ships.
  const combined = parseCombinedRef(params.ref);
  const ref = combined ? combined.ownerId : parseRef(params.ref);
  const wing = combined ? combined.wing : parseWing(params.wing);

  let linkError: string | null = null;

  if (hasLinkParams && (!ref || !wing)) {
    // A ref/wing was present in the URL but failed to parse - malformed,
    // not simply absent, so don't fall through to the bootstrap case.
    linkError = "Invalid referral link.";
  } else {
    try {
      linkError = await checkReferralLink(ref, wing);
    } catch {
      // Fail open on a DB error - registerUserInDb() on submit is the real,
      // authoritative check either way.
      linkError = null;
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="A one-time 1,000 PKR deposit activates your account and referral link."
    >
      {linkError ? (
        <div className="space-y-3 rounded-md bg-red-50 p-4 text-sm text-red-800">
          <p className="font-medium">{linkError}</p>
          <p className="text-red-700">
            Ask the person who invited you for a fresh referral link, or{" "}
            <Link href="/login" className="font-medium underline">
              sign in
            </Link>{" "}
            if you already have an account.
          </p>
        </div>
      ) : (
        <RegisterForm refId={ref} wing={wing} />
      )}
    </AuthLayout>
  );
}
