"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/LocaleProvider";
import { GM_NAV_ITEMS } from "@/lib/gmNav";
import { SM_NAV_ITEMS } from "@/lib/smNav";

// App-style fixed bottom tab bar for mobile/small screens (lg:hidden) -
// mirrors AccountantBottomNav.tsx / AdminBottomNav.tsx. GMSidebar shows the
// same 3 items on desktop.
// See GMSidebar.tsx's `variant` prop comment - a plain string crosses
// the server/client boundary safely, the nav array with its icon
// components never does.
export function GMBottomNav({ variant = "gm" }: { variant?: "gm" | "sm" } = {}) {
  const navItems = variant === "sm" ? SM_NAV_ITEMS : GM_NAV_ITEMS;
  const pathname = usePathname();
  const { t } = useLocale();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center overflow-x-auto border-t border-border bg-card dark:border-white/10 dark:bg-card lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {navItems.map((item) => {
        const isActive =
          item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex w-20 shrink-0 flex-col items-center gap-1 py-2.5 text-[11px] font-medium sm:w-24"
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
