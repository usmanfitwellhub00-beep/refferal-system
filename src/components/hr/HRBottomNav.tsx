"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/LocaleProvider";
import { HR_NAV_ITEMS } from "@/lib/hrNav";
import type { Profile } from "@/types/database.types";

// App-style fixed bottom tab bar for mobile/small screens (lg:hidden) -
// mirrors AccountantBottomNav.tsx / GMBottomNav.tsx / AdminBottomNav.tsx.
// HRSidebar shows the same items on desktop.
export function HRBottomNav({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const { t } = useLocale();
  const navItems = HR_NAV_ITEMS;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center overflow-x-auto border-t border-border bg-card dark:border-white/10 dark:bg-card lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {navItems.map((item) => {
        const isActive = item.href === "/hr" ? pathname === "/hr" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex w-16 shrink-0 flex-col items-center gap-1 py-2.5 text-[11px] font-medium sm:w-20"
          >
            <Icon size={20} className={cn(isActive ? "text-brand-600" : "text-muted-foreground")} />
            <span className={cn("truncate px-0.5", isActive ? "text-brand-600" : "text-muted-foreground")}>
              {t(item.labelKey)}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
