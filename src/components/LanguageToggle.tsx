"use client";

import { Languages } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { cn } from "@/lib/utils";

// Pairs with ThemeToggle wherever that appears (login header, admin
// topbar, the dashboard/accountant Navbar) - same visual weight, same
// localStorage-backed persistence pattern.
export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useLocale();
  const isUrdu = locale === "ur";

  return (
    <button
      type="button"
      onClick={() => setLocale(isUrdu ? "en" : "ur")}
      title={isUrdu ? "Switch to English" : "اردو میں دیکھیں"}
      className={cn(
        "flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-muted px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent dark:border-white/10",
        className
      )}
    >
      <Languages size={15} />
      {isUrdu ? "EN" : "اردو"}
    </button>
  );
}
