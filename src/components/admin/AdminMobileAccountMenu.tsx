"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { ChangePasswordDialog } from "@/components/admin/ChangePasswordDialog";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ROLE_LABELS, profileHrefForRole, isStaffRole } from "@/lib/constants";
import { cx } from "@/lib/utils";
import type { Profile } from "@/types/database.types";

// The one profile/account control, shared by every role's mobile AND
// desktop header (AdminTopbar/AccountantTopbar/GMTopbar/HRTopbar). Every
// role now has a real profile page (see profileHrefForRole in
// constants.ts), so the trigger always reads as an open-a-dropdown
// control: "labeled" (desktop - plenty of room) shows the avatar, the
// person's name and a chevron, styled like the pill buttons next to it
// (Change Password, Logout); "icon" (mobile - no room for the name)
// keeps just the avatar plus a small chevron badge so it still reads as
// a dropdown trigger rather than a plain static avatar. Desktop now has
// its own always-visible Change Password button in the header, so this
// dropdown's Change Password row is mobile-only (lg:hidden). Logout
// lives directly in the header on both breakpoints (see LogoutButton.tsx)
// rather than inside this dropdown; this menu's own job is just the
// account summary and a link through to the full profile page.
export function AdminMobileAccountMenu({
  profile,
  variant = "labeled",
  loginMode,
}: {
  profile: Profile;
  variant?: "labeled" | "icon";
  loginMode?: "code" | "credentials" | null;
}) {
  const [open, setOpen] = useState(false);
  const { t } = useLocale();
  const roleLabel = ROLE_LABELS[profile.role] ?? profile.role;
  const initial = profile.full_name.charAt(0).toUpperCase();
  // Only staff (admin/hr/accountant/owner) have a real, user-set
  // password to change - a plain member/GM/SM signs in with their
  // referral code (which IS the credential, assigned not chosen), so
  // there is nothing for them to change here. See isStaffRole() in
  // src/lib/auth.ts.
  const canChangePassword = isStaffRole(profile.role);
  const profileHref = profileHrefForRole(profile.role, loginMode);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={profile.full_name}
        aria-label={t("common.profile")}
        aria-expanded={open}
        className={cx(
          "flex h-9 shrink-0 items-center rounded-full border border-border bg-muted transition-colors hover:bg-accent dark:border-white/10",
          variant === "icon" ? "gap-0.5 ps-0.5 pe-1.5" : "gap-2 ps-1.5 pe-3"
        )}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
          {initial}
        </span>
        {variant === "labeled" && (
          <span className="max-w-[8rem] truncate text-sm font-medium text-foreground">
            {profile.full_name}
          </span>
        )}
        <ChevronDown
          size={variant === "icon" ? 14 : 15}
          className={cx(
            "shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute end-0 top-11 z-50 w-60 rounded-xl border border-border bg-card p-3 shadow-xl dark:border-white/10 dark:bg-card">
            <Link
              href={profileHref}
              onClick={() => setOpen(false)}
              className="-mx-1 -mt-1 flex items-center justify-between gap-2 rounded-lg px-1 py-1.5 transition-colors hover:bg-muted"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("common.profile")}
                </p>
                <p className="truncate text-sm font-medium text-foreground">{profile.full_name}</p>
                <p className="text-xs text-muted-foreground">{roleLabel}</p>
              </div>
              <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
            </Link>

            <div className="mt-3 space-y-2">
              {canChangePassword && (
                <ChangePasswordDialog
                  triggerClassName="flex w-full items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted lg:hidden"
                />
              )}
              {/* Also reachable directly in the header (see LogoutButton.tsx's
                  own comment) - this copy makes it discoverable from inside
                  the profile/account menu too, on every role's dropdown,
                  since that's the one place every role shares. */}
              <LogoutButton className="w-full justify-center" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
