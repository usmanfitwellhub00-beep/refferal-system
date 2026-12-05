"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Copy, Check, Network, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { logoutUser } from "@/actions/auth";
import { cn, shortId } from "@/lib/utils";
import { ROLE_LABELS, profileHrefForRole } from "@/lib/constants";
import { IdleLogout } from "@/components/auth/IdleLogout";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useSidebarCollapse } from "@/components/dashboard/GMShell";
import { GM_NAV_ITEMS } from "@/lib/gmNav";
import { SM_NAV_ITEMS } from "@/lib/smNav";
import type { Profile } from "@/types/database.types";

// Desktop-only (lg+) left sidebar for the GM's dashboard - mirrors
// AccountantSidebar.tsx's chrome exactly (same h-20 logo block flush with
// GMTopbar's desktop header, same signed-in-as footer), just without the
// search box / collapsible groups since there are only three nav items.
// GMBottomNav is the mobile/small-screen equivalent.
//
// Can collapse to an icon-only rail (useSidebarCollapse, from GMShell) so
// a wide view - most useful for the SM's branching tree page - gets more
// room on a laptop screen without leaving the dashboard.
export function GMSidebar({
  profile,
  loginMode,
  variant = "gm",
}: {
  profile: Profile;
  loginMode?: "code" | "credentials" | null;
  // Lets the same sidebar chrome serve a Sale Manager too (see
  // SM_NAV_ITEMS in src/lib/smNav.ts and dashboard/layout.tsx) - a plain
  // string, not the nav items array itself: dashboard/layout.tsx is a
  // Server Component, and a NavItem's `icon` is a component reference -
  // passing that array across the server/client boundary as a prop
  // throws at render time ("Functions cannot be passed directly to
  // Client Components"). The array with its icon components stays
  // entirely on this side of the boundary, imported directly here, same
  // as the original GM-only version did.
  variant?: "gm" | "sm";
}) {
  const navItems = variant === "sm" ? SM_NAV_ITEMS : GM_NAV_ITEMS;
  const pathname = usePathname();
  const { t } = useLocale();
  const toast = useToast();
  const { collapsed, toggle } = useSidebarCollapse();
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const roleLabel = ROLE_LABELS[profile.role] ?? profile.role;
  const displayId = shortId(profile.id, profile.role);
  const profileHref = profileHrefForRole(profile.role, loginMode);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email ?? "");
      setCopiedEmail(true);
      toast.info(t("toast.emailCopied"));
      setTimeout(() => setCopiedEmail(false), 1500);
    } catch {
      // Clipboard API can be unavailable - ignore.
    }
  }

  async function copyId() {
    try {
      await navigator.clipboard.writeText(displayId);
      setCopiedId(true);
      toast.info(t("toast.idCopied"));
      setTimeout(() => setCopiedId(false), 1500);
    } catch {
      // Clipboard API can be unavailable - ignore.
    }
  }

  return (
    <aside
      className={cn(
        "fixed inset-y-0 start-0 z-30 hidden flex-col border-e border-border bg-card transition-[width] duration-200 ease-in-out dark:border-white/10 dark:bg-card lg:flex",
        collapsed ? "w-20" : "w-64"
      )}
    >
      <IdleLogout />

      <div
        className={cn(
          "flex h-20 shrink-0 items-center border-b border-border dark:border-white/10",
          collapsed ? "flex-col justify-center gap-1.5 px-2" : "justify-between gap-2.5 px-5"
        )}
      >
        <div className={cn("flex min-w-0 items-center gap-2.5", collapsed && "flex-col gap-1")}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Network size={18} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="block truncate text-base font-semibold text-foreground">
                {t("common.referralPortal")}
              </span>
              <p className="truncate text-xs text-brand-600 dark:text-brand-300">
                {roleLabel} {t("common.panel")}
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={toggle}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-brand-50 hover:text-brand-700"
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      <nav className={cn("flex-1 space-y-1 overflow-y-auto py-4", collapsed ? "px-2" : "px-3")}>
        {navItems.map((item) => {
          const isActive =
            item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? t(item.labelKey) : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium transition-colors",
                collapsed ? "justify-center px-0" : "px-3",
                isActive
                  ? "bg-brand-600 text-white shadow-sm"
                  : "text-muted-foreground hover:bg-brand-50 hover:text-brand-700"
              )}
            >
              <Icon size={18} className={cn("shrink-0", isActive ? "text-white" : "text-muted-foreground")} />
              {!collapsed && t(item.labelKey)}
            </Link>
          );
        })}
      </nav>

      <div className={cn("border-t border-border py-4 dark:border-white/10", collapsed ? "px-2" : "px-3")}>
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <Link
              href={profileHref}
              title={`${profile.full_name} - ${t("common.signedInAs")}`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              {profile.full_name.charAt(0).toUpperCase()}
            </Link>
            <form action={logoutUser}>
              <button
                type="submit"
                title={t("common.logout")}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 transition-colors hover:bg-red-100"
              >
                <LogOut size={16} />
              </button>
            </form>
          </div>
        ) : (
          <>
            <Link
              href={profileHref}
              title="Profile management"
              className="block cursor-pointer rounded-xl bg-muted px-3 py-3 transition-colors hover:bg-accent"
            >
              <p className="mb-2 text-[11px] uppercase tracking-wide text-muted-foreground">{t("common.signedInAs")}</p>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
                  {profile.full_name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{profile.full_name}</p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span className="font-mono text-[11px] text-muted-foreground">ID: {displayId}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        copyId();
                      }}
                      title="Copy ID"
                      className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      {copiedId ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    copyEmail();
                  }}
                  title="Copy email"
                  className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {copiedEmail ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </Link>
            <form action={logoutUser} className="mt-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100"
              >
                <LogOut size={16} />
                {t("common.logout")}
              </button>
            </form>
          </>
        )}
      </div>
    </aside>
  );
}
