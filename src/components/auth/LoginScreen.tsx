import { Network } from "lucide-react";
import { LoginBanner } from "@/components/auth/LoginBanner";
import { LoginForm } from "@/components/auth/LoginForm";

// The login screen is always English and always left-to-right, regardless
// of whatever language the portal is currently set to. Urdu is a
// portal-only preference - set from inside the portal (AdminTopbar/
// Navbar), applies only inside the portal, and never bleeds back onto
// this public screen even though both read the same stored preference,
// because this screen simply never reads it at all.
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
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg sm:hidden">
        <Network size={26} />
      </span>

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
