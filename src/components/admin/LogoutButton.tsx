"use client";

import { LogOut } from "lucide-react";
import { logoutUser } from "@/actions/auth";
import { useLocale } from "@/components/providers/LocaleProvider";
import { cx } from "@/lib/utils";

// Logout now lives directly in the header (both breakpoints) instead of
// being buried in the avatar dropdown - this is the one place that
// renders it there. "labeled" matches the desktop header's other pill
// buttons (Change Password); "icon" is the compact circle used wherever
// there's no room for the text (mobile header).
export function LogoutButton({
  variant = "labeled",
  className,
}: {
  variant?: "labeled" | "icon";
  className?: string;
}) {
  const { t } = useLocale();

  return (
    <form action={logoutUser}>
      <button
        type="submit"
        title={t("common.logout")}
        aria-label={t("common.logout")}
        className={cx(
          variant === "icon"
            ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600 transition-colors hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
            : "inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300",
          className
        )}
      >
        <LogOut size={variant === "icon" ? 16 : 15} />
        {variant === "labeled" && t("common.logout")}
      </button>
    </form>
  );
}
