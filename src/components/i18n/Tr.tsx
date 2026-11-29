"use client";

import { useLocale } from "@/components/providers/LocaleProvider";
import type { TranslationKey } from "@/lib/i18n/translations";

// Drop-in inline translator: a tiny client component a server component
// can render as a child for one static label, without itself becoming a
// client component. Use this for page content outside the admin chrome
// (which already gets its labels from useLocale() directly, since
// AdminSidebar/AdminTopbar/etc. are already client components).
export function Tr({ k }: { k: TranslationKey }) {
  const { t } = useLocale();
  return <>{t(k)}</>;
}
