import { LayoutDashboard, Link2, ListTree, UserCheck, type LucideIcon } from "lucide-react";
import type { TranslationKey } from "@/lib/i18n/translations";

export type NavItem = { href: string; label: string; labelKey: TranslationKey; icon: LucideIcon };

// Flat list (no groups, no search box) - mirrors accountantNav.ts. Only the
// GM gets this: their content (notably the full org-wide network tree) is
// too long to share one scrolling page with the stats/links content, so
// it's split into its own small set of routes under /dashboard. Shared by
// GMSidebar (desktop) and GMBottomNav (mobile). Regular members never see
// this - they stay on the single combined /dashboard page (see
// src/app/dashboard/page.tsx and src/app/dashboard/layout.tsx's is_gm
// branch).
export const GM_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Overview", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { href: "/dashboard/links", label: "Referral Links", labelKey: "nav.referralLinks", icon: Link2 },
  { href: "/dashboard/network", label: "Network", labelKey: "nav.network", icon: ListTree },
  {
    href: "/dashboard/approved-users",
    label: "Approved Users",
    labelKey: "nav.approvedUsers",
    icon: UserCheck,
  },
];
