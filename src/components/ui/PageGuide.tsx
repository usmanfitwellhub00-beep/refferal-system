"use client";

import { useState } from "react";
import { Info, ChevronDown } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { cn } from "@/lib/utils";

// Collapsible "how this page is structured" banner, shown at the top of a
// section's main content. Purely explanatory - no data dependency, safe to
// drop onto any page.
//
// This uses the brand-* scale directly (not the background/foreground
// tokens), since it's a deliberately colored accent callout rather than a
// neutral surface, so it gets its own explicit dark: variants instead of
// riding the generic light/dark token swap.
export function PageGuide({
  title,
  children,
  defaultOpen = false,
}: {
  title?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const { t } = useLocale();
  const resolvedTitle = title ?? t("common.pageGuide");

  return (
    <div className="rounded-2xl border border-brand-200 bg-brand-50 dark:border-brand-900 dark:bg-brand-950/60">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start"
      >
        <span className="flex items-center gap-2 text-sm font-medium text-brand-900 dark:text-brand-100">
          <Info size={16} className="shrink-0 text-brand-600 dark:text-brand-400" />
          {resolvedTitle}
        </span>
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-brand-600 transition-transform dark:text-brand-400",
            open && "rotate-180"
          )}
        />
      </button>
      {open && (
        <div className="space-y-1.5 border-t border-brand-200 px-4 py-3 text-sm text-brand-800 dark:border-brand-900 dark:text-brand-200">
          {children}
        </div>
      )}
    </div>
  );
}
