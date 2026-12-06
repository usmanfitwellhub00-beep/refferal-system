import { Network } from "lucide-react";
import { LoginBanner } from "@/components/auth/LoginBanner";
import { LoginForm } from "@/components/auth/LoginForm";
import { LanguageToggle } from "@/components/LanguageToggle";

// The login screen is always left-to-right regardless of locale (see the
// project-wide dir="ltr" convention - RTL layout was never built, only
// text swapping - matching every other shell in the portal). It now DOES
// read the portal-wide language toggle though: previously this screen
// never read the stored locale at all, so switching to Urdu anywhere in
// the portal had no effect here. See LoginBanner.tsx (desktop toggle) and
// the mobile row just below (mobile toggle).
//
// Desktop/tablet (sm+) is untouched - the original gradient header
// banner with the card pulled up under it (-mt-8), exactly as before.
// Mobile only: no banner strip - just a small Referral Portal mark
// above the card, with the whole login section centered in the
// viewport. Every mobile-only utility below is cancelled back to the
// original value at sm: so desktop never changes.
export function LoginScreen({ showIdleNotice }: { showIdleNotice?: boolean }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-muted px-4 py-10 sm:block sm:px-0 sm:py-0">
      <div className="flex w-full max-w-md items-center justify-between sm:hidden">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg">
          <Network size={26} />
        </span>
        <LanguageToggle />
      </div>

      <div className="hidden sm:block">
        <LoginBanner />
      </div>

      <div className="w-full max-w-md sm:mx-auto sm:-mt-8 sm:px-0 sm:pb-16">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xl dark:border-white/10 dark:bg-card sm:p-8">
          <LoginForm showIdleNotice={showIdleNotice} />
        </div>
      </div>
    </main>
  );
}
