import { ListTree, LayoutDashboard, Link2 } from "lucide-react";
import type { NavItem } from "@/lib/gmNav";

// Sale Manager's own nav - same chrome as GMSidebar/GMBottomNav (see
// gmNav.ts and GMSidebar.tsx/GMBottomNav.tsx's navItems prop), but
// Network is the FIRST/default tab per the client's explicit
// instruction: an SM lands on their hierarchy tree right after login,
// not a balances page (see /dashboard/tree). The word "Dashboard" is
// deliberately never shown as visible text here - "Overview" covers the
// balances/seats page instead (/dashboard/overview), the same
// convention GM's own nav already uses for its first item.
export const SM_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard/tree", label: "Network", labelKey: "nav.network", icon: ListTree },
  { href: "/dashboard/overview", label: "Overview", labelKey: "nav.overview", icon: LayoutDashboard },
  { href: "/dashboard/links", label: "Referral Links", labelKey: "nav.referralLinks", icon: Link2 },
];
