"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ALL_NAV_ITEMS } from "@/lib/adminNav";
import type { Profile } from "@/types/database.types";

// App-style fixed bottom tab bar for mobile/small screens (lg:hidden) -
// replaces the old hamburger/drawer pattern. The desktop sidebar (lg+)
// shows the same items grouped; this flattens them into one row.
export function AdminBottomNav({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const { t } = useLocale();
  const navItems = ALL_NAV_ITEMS;

  // overflow-x-auto + shrink-0 columns (rather than flex-1) so adding more
  // sections over time degrades to a horizontal swipe instead of squeezing
  // every label down to the point of wrapping/overlap on narrow phones.
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center overflow-x-auto border-t border-border bg-card dark:border-white/10 dark:bg-card lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {navItems.map((item) => {
        const isActive =
          item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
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
