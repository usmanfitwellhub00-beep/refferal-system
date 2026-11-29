import { cx } from "@/lib/utils";
import type { HTMLAttributes } from "react";

// Flat, fully opaque card - solid bg-card, a crisp visible border and a
// real shadow for separation. No translucency/blur: those read as hazy
// and "not sharp" against the reference design the client wants to match
// (see the git history on this file for the earlier glass version).
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-[0_1px_2px_rgb(0,0,0,0.05),0_12px_32px_rgb(0,0,0,0.08)] dark:border-white/15 dark:bg-card dark:shadow-[0_1px_2px_rgb(0,0,0,0.3),0_12px_32px_rgb(0,0,0,0.45)]",
        className
      )}
      {...props}
    />
  );
}
