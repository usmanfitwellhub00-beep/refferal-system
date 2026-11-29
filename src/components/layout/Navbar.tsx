import Link from "next/link";
import { Network } from "lucide-react";
import type { Profile } from "@/types/database.types";
import { IdleLogout } from "@/components/auth/IdleLogout";
import { ThemeToggle } from "@/components/admin/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { AdminMobileAccountMenu } from "@/components/admin/AdminMobileAccountMenu";

const TOGGLE_PILL_CLASS =
  "flex h-9 shrink-0 items-center gap-1 rounded-full border border-border bg-muted px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent dark:border-white/10";
const TOGGLE_CIRCLE_CLASS =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground transition-colors hover:bg-accent dark:border-white/10";

// Brand-aware and dark-mode-aware, matching AdminTopbar - this was
// previously a hardcoded bg-black bar with fixed zinc/white text that
// never responded to the theme toggle at all, in either mode. The logo
// badge + h-20 height now also mirror AdminSidebar's logo block, so a
// member/GM's header reads as the same product as the admin panel
// instead of a plainer, unrelated-looking page.
//
// Account control: same AdminMobileAccountMenu/LogoutButton pair every
// other role's header uses (despite the "Admin" name, both are shared,
// role-agnostic components - see AdminMobileAccountMenu.tsx). "icon"
// below lg (avatar + small chevron badge, no name - there's no room),
// "labeled" at lg+ (avatar + full name + chevron, reads as a proper
// dropdown trigger) - this single header has no separate mobile/desktop
// markup split like the staff topbars do, so both variants are rendered
// here and toggled with the same lg: breakpoint convention instead.
export function Navbar({
  profile,
  homeHref,
  loginMode,
}: {
  profile: Profile;
  homeHref: string;
  loginMode?: "code" | "credentials" | null;
}) {
  return (
    <header className="border-b border-border bg-card dark:border-white/10 dark:bg-card">
      <IdleLogout />
      <div className="mx-auto flex h-20 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href={homeHref} className="flex items-center gap-2.5 font-semibold text-foreground">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Network size={18} />
          </span>
          Referral Portal
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageToggle className={TOGGLE_PILL_CLASS} />
          <ThemeToggle className={TOGGLE_CIRCLE_CLASS} />
          <LogoutButton variant="icon" className="lg:hidden" />
          <LogoutButton className="hidden lg:inline-flex" />
          <span className="lg:hidden">
            <AdminMobileAccountMenu profile={profile} variant="icon" loginMode={loginMode} />
          </span>
          <span className="hidden lg:inline-block">
            <AdminMobileAccountMenu profile={profile} loginMode={loginMode} />
          </span>
        </div>
      </div>
    </header>
  );
}
