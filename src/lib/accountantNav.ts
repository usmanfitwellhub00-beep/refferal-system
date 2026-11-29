import { LayoutDashboard, Wallet, Layers, type LucideIcon } from "lucide-react";
import type { TranslationKey } from "@/lib/i18n/translations";

export type NavItem = { href: string; label: string; labelKey: TranslationKey; icon: LucideIcon };

// Flat list (no groups, no search box) - the accountant portal only has
// two sections, so AdminSidebar's collapsible-group/search pattern would
// be overkill here. Shared by AccountantSidebar (desktop) and
// AccountantBottomNav (mobile), same as adminNav.ts is for admin.
export const ACCOUNTANT_NAV_ITEMS: NavItem[] = [
  { href: "/accountant", label: "Dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  {
    href: "/accountant/deposits",
    label: "Incoming Deposits",
    labelKey: "nav.incomingDeposits",
    icon: Wallet,
  },
  { href: "/accountant/all-deposits", label: "Deposits", labelKey: "nav.deposits", icon: Layers },
];
