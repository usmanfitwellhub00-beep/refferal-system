import { ThemeToggle } from "@/components/admin/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ChangePasswordDialog } from "@/components/admin/ChangePasswordDialog";
import { AdminMobileAccountMenu } from "@/components/admin/AdminMobileAccountMenu";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { Tr } from "@/components/i18n/Tr";
import { ROLE_LABELS, isStaffRole } from "@/lib/constants";
import type { Profile } from "@/types/database.types";

// Desktop header (lg+, next to the fixed sidebar) plus a compact mobile
// twin - mirrors AccountantTopbar.tsx / AdminTopbar.tsx exactly.
// ChangePasswordDialog and AdminMobileAccountMenu are shared as-is (not
// admin-specific despite the folder name: both just take a `profile` prop
// and work for any role).
export function GMTopbar({
  profile,
  loginMode,
}: {
  profile: Profile;
  loginMode?: "code" | "credentials" | null;
}) {
  const roleLabel = ROLE_LABELS[profile.role] ?? profile.role;
  // Same rule as AdminMobileAccountMenu: a GM/SM (role "user") signs in
  // with their referral code, not a chosen password, so there is
  // nothing here for them to change.
  const canChangePassword = isStaffRole(profile.role);

  return (
    <>
      {/* Mobile */}
      <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 dark:border-white/10 dark:bg-card lg:hidden">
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
      </header>

      {/* Desktop */}
      <header className="hidden h-20 items-center justify-between gap-4 border-b border-border bg-card px-6 dark:border-white/10 dark:bg-card lg:flex">
        <div />

        <div className="flex items-center gap-3">
          {canChangePassword && <ChangePasswordDialog />}
          <LanguageToggle />
          <ThemeToggle />
          <LogoutButton />
          <AdminMobileAccountMenu profile={profile} loginMode={loginMode} />
        </div>
      </header>
    </>
  );
}
