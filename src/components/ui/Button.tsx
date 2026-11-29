import { cx } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "sm" | "md";

// Dark mode gets its own hover/text shades here, not just a straight
// reuse of the light-mode ones - the --brand-* scale is a fixed palette
// (same hex in light and dark, see globals.css), so a light-mode hover
// that DARKENS (hover:bg-brand-700) or a near-white hover fill
// (hover:bg-brand-50) either blends into the already-dark page or washes
// out text-foreground (near-white in dark mode) against it - both read
// as "hover does nothing" / low-contrast on a dark background. Dark mode
// instead LIGHTENS on hover and uses a translucent dark tint for the
// soft-hover backgrounds, and ghost/secondary text brightens to
// brand-300 so it stays clearly visible against the dark page.
const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-brand-600 text-white hover:bg-brand-700 disabled:bg-brand-300 dark:hover:bg-brand-500",
  secondary:
    "bg-card text-foreground border border-border hover:bg-brand-50 hover:border-brand-300 dark:hover:bg-brand-950/50 dark:hover:border-brand-400",
  danger:
    "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300 dark:hover:bg-red-500",
  ghost:
    "text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-950/50",
};

// "md" matches the original (only) size exactly, so every existing call
// site is unaffected; "sm" is for tight spaces like a dense table row.
const SIZE_CLASSES: Record<Size, string> = {
  sm: "gap-1.5 rounded-lg px-2.5 py-1.5 text-xs",
  md: "gap-2 rounded-xl px-4 py-2 text-sm",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={cx(
        "inline-flex items-center justify-center font-medium transition-colors disabled:cursor-not-allowed",
        SIZE_CLASSES[size],
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}
