import Link from "next/link";
import { Network } from "lucide-react";
import type { Profile } from "@/types/database.types";
import { IdleLogout } from "@/components/auth/IdleLogout";
import { ThemeToggle } from "@/components/admin/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { AdminMobileAccountMenu } from "@/components/admin/AdminMobileAccountMenu";
import { Tr } from "@/components/i18n/Tr";
import { ROLE_LABELS } from "@/lib/constants";

// Two separate headers (mobile lg:hidden / desktop hidden lg:flex) -
// mirrors GMTopbar.tsx/AdminTopbar.tsx/AccountantTopbar.tsx exactly,
// instead of the single flex-wrap header this used to be.
//
// The old single-header version tried to toggle each control's own
// variant with a className passed INTO the component (e.g.
// <LogoutButton className="hidden lg:inline-flex" />) while that
// component's OWN base classes already included an unconditional
// "inline-flex". Two unconditional, equal-specificity display utilities
// ("inline-flex" from the component's base, "hidden" from the passed
// className) on the same element race on Tailwind's internal stylesheet
// generation order rather than the intended breakpoint - that's exactly
// what produced the mobile glitch (icon-only Logout AND the labeled
// pill both rendering at once, cramped together). Two separate headers,
// each rendering exactly one (unconditionally-styled) variant of every
// control, makes that kind of conflict impossible by construction - the
// same reason GMTopbar's mobile header has never shown this glitch.
export function Navbar({
  profile,
  homeHref,
  loginMode,
}: {
  profile: Profile;
  homeHref: string;
  loginMode?: "code" | "credentials" | null;
}) {
  const roleLabel = ROLE_LABELS[profile.role] ?? profile.role;

  return (
    <header className="border-b border-border bg-card dark:border-white/10 dark:bg-card">
      <IdleLogout />

      {/* Mobile */}
      <div className="flex items-center justify-between px-4 py-3 lg:hidden">
        <div>
          <p className="text-sm font-semibold text-foreground">
            <Tr k="common.referralPortal" />
          </p>
          <p className="text-xs text-brand-600">
            {roleLabel} <Tr k="common.panel" />
          </p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle className="flex h-9 shrink-0 items-center gap-1 rounded-full border border-border bg-muted px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent dark:border-white/10" />
          <ThemeToggle className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground transition-colors hover:bg-accent dark:border-white/10" />
          <LogoutButton variant="icon" />
          <AdminMobileAccountMenu profile={profile} variant="icon" loginMode={loginMode} />
        </div>
      </div>

      {/* Desktop */}
      <div className="mx-auto hidden h-20 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:flex lg:px-8">
        <Link href={homeHref} className="flex items-center gap-2.5 font-semibold text-foreground">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Network size={18} />
          </span>
          Referral Portal
        </Link>
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <ThemeToggle />
          <LogoutButton />
          <AdminMobileAccountMenu profile={profile} loginMode={loginMode} />
        </div>
      </div>
    </header>
  );
}
