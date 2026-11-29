import {
  LayoutDashboard,
  Users,
  ListTree,
  Wallet,
  BarChart3,
  Briefcase,
  Coins,
  Link2,
  Layers,
  type LucideIcon,
} from "lucide-react";
import type { TranslationKey } from "@/lib/i18n/translations";

// label stays plain English - it's what the sidebar search box matches
// against and what keys the collapse-state record. labelKey is purely for
// display (t(item.labelKey)), so Urdu never has to touch that logic.
export type NavItem = { href: string; label: string; labelKey: TranslationKey; icon: LucideIcon };
export type NavGroup = {
  label: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
  items: NavItem[];
};

// Shared by AdminSidebar (desktop) and AdminBottomNav (mobile) - kept in a
// plain, directive-free module (not inside either "use client" component
// file) so it's just an ordinary synchronous import for both, with no
// cross-client-component boundary to race on.
//
// Mirrors the reference layout: one standalone top item (Dashboard, no
// group label) followed by labeled, collapsible groups, each with its own
// icon next to the group label (not just the chevron).
export const STANDALONE_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
];

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "People",
    labelKey: "nav.group.people",
    icon: Users,
    items: [
      { href: "/admin/users", label: "Users", labelKey: "nav.users", icon: Users },
      { href: "/admin/network", label: "Hierarchy", labelKey: "nav.hierarchy", icon: ListTree },
      { href: "/admin/steps", label: "Steps", labelKey: "nav.steps", icon: Layers },
      {
        href: "/admin/referral-links",
        label: "Referrals",
        labelKey: "nav.referrals",
        icon: Link2,
      },
    ],
  },
  {
    label: "Operations",
    labelKey: "nav.group.operations",
    icon: Briefcase,
    items: [
      { href: "/admin/deposits", label: "Deposits", labelKey: "nav.deposits", icon: Wallet },
      {
        href: "/admin/commissions",
        label: "Commissions",
        labelKey: "nav.commissions",
        icon: Coins,
      },
      { href: "/admin/reports", label: "Reports", labelKey: "nav.reports", icon: BarChart3 },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = [
  ...STANDALONE_ITEMS,
  ...NAV_GROUPS.flatMap((group) => group.items),
];
