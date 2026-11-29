import { LayoutDashboard, UserX, type LucideIcon } from "lucide-react";
import type { TranslationKey } from "@/lib/i18n/translations";

export type NavItem = { href: string; label: string; labelKey: TranslationKey; icon: LucideIcon };

// Flat list (no groups, no search box) - mirrors accountantNav.ts / gmNav.ts.
// HR workflows haven't landed yet (see src/app/hr/page.tsx's scaffold
// notice), so this is just the one standalone item for now - more items
// get appended here as each HR feature ships, without touching
// HRSidebar/HRBottomNav at all.
export const HR_NAV_ITEMS: NavItem[] = [
  { href: "/hr", label: "Dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  {
    href: "/hr/unverified",
    label: "Unverified Persons",
    labelKey: "nav.unverifiedPersons",
    icon: UserX,
  },
];
