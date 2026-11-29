"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Search, Copy, Check, ChevronDown, Network } from "lucide-react";
import { logoutUser } from "@/actions/auth";
import { cn } from "@/lib/utils";
import { ROLE_LABELS, profileHrefForRole } from "@/lib/constants";
import { IdleLogout } from "@/components/auth/IdleLogout";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { STANDALONE_ITEMS, NAV_GROUPS } from "@/lib/adminNav";
import { shortId } from "@/lib/utils";
import type { Profile } from "@/types/database.types";

// Desktop-only (lg+) left sidebar: white themed, no hamburger drawer - on
// small screens AdminBottomNav (an app-style fixed tab bar) handles
// navigation instead, and AdminTopbar's mobile twin just shows branding.
//
// The logo block below is exactly h-20 to flush-align with AdminTopbar's
// desktop header (also h-20), so the two read as one continuous bar split
// by this aside's border-r, matching the reference layout.
export function AdminSidebar({
  profile,
  loginMode,
}: {
  profile: Profile;
  loginMode?: "code" | "credentials" | null;
}) {
  const pathname = usePathname();
  const { t } = useLocale();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const roleLabel = ROLE_LABELS[profile.role] ?? profile.role;
  const displayId = shortId(profile.id, profile.role);
  const profileHref = profileHrefForRole(profile.role, loginMode);
  const standaloneItems = STANDALONE_ITEMS;

  const q = query.trim().toLowerCase();
  const isSearching = q.length > 0;

  const filteredStandalone = useMemo(
    () => standaloneItems.filter((item) => !isSearching || item.label.toLowerCase().includes(q)),
    [isSearching, q, standaloneItems]
  );

  const filteredGroups = useMemo(() => {
    if (!isSearching) return NAV_GROUPS;
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => item.label.toLowerCase().includes(q)),
    })).filter((group) => group.items.length > 0);
  }, [isSearching, q]);

  function toggleGroup(label: string) {
    setCollapsed((prev) => ({ ...prev, [label]: !prev[label] }));
  }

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

  function renderItem(item: (typeof STANDALONE_ITEMS)[number]) {
    const isActive = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        className={cn(
          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
          isActive
            ? "bg-brand-600 text-white shadow-sm"
            : "text-muted-foreground hover:bg-brand-50 hover:text-brand-700"
        )}
      >
        <Icon size={18} className={cn("shrink-0", isActive ? "text-white" : "text-muted-foreground")} />
        {t(item.labelKey)}
      </Link>
    );
  }

  return (
    <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col border-e border-border bg-card dark:border-white/10 dark:bg-card lg:flex">
      <IdleLogout />

      <div className="flex h-20 shrink-0 items-center gap-2.5 border-b border-border px-5 dark:border-white/10">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
          <Network size={18} />
        </div>
        <div>
          <span className="text-base font-semibold text-foreground">{t("common.referralPortal")}</span>
          <p className="text-xs text-brand-600 dark:text-brand-300">
            {roleLabel} {t("common.panel")}
          </p>
        </div>
      </div>

      <div className="px-3 pt-4">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("common.searchMenu")}
            className="w-full rounded-xl border border-border bg-muted py-2 ps-9 pe-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-400 focus:outline-none focus:ring-1 focus:ring-brand-400"
          />
        </div>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {filteredStandalone.length > 0 && (
          <div className="space-y-1">{filteredStandalone.map(renderItem)}</div>
        )}

        {filteredGroups.map((group) => {
          const isOpen = isSearching || !collapsed[group.label];
          const GroupIcon = group.icon;
          return (
            <div key={group.label}>
              <button
                type="button"
                onClick={() => toggleGroup(group.label)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start transition-colors hover:bg-muted"
              >
                <GroupIcon size={16} className="shrink-0 text-muted-foreground" />
                <span className="flex-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t(group.labelKey)}
                </span>
                <ChevronDown
                  size={14}
                  className={cn(
                    "shrink-0 text-muted-foreground transition-transform",
                    isOpen ? "rotate-0" : "-rotate-90"
                  )}
                />
              </button>
              {isOpen && (
                // Vertical guide line tying each group's items back to its
                // header, like a small tree/hierarchy diagram - ms aligns
                // it under the group icon, border-s is the line itself.
                <div className="ms-[18px] space-y-1 border-s border-border ps-3.5">
                  {group.items.map(renderItem)}
                </div>
              )}
            </div>
          );
        })}

        {filteredStandalone.length === 0 && filteredGroups.length === 0 && (
          <p className="px-3 text-sm text-muted-foreground">No matching section.</p>
        )}
      </nav>

      <div className="border-t border-border px-3 py-4 dark:border-white/10">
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
      </div>
    </aside>
  );
}
