"use client";

import { useState, useTransition } from "react";
import { Sparkles, Clock } from "lucide-react";
import { requestSmPromotionAction } from "@/actions/salesManager";
import { useToast } from "@/components/providers/ToastProvider";
import { useLocale } from "@/components/providers/LocaleProvider";

// Lets an active GM ask the admin to convert their account to Sale
// Manager (see requestSmPromotionAction in src/actions/salesManager.ts).
// Only ever rendered for an is_gm, non-SM profile (see dashboard/page.tsx)
// - per the client's explicit rule, GM is the only account type that can
// be promoted to SM, and it always goes through this admin-approval flow,
// never a self-serve payment.
export function RequestSmPromotionCard({ alreadyRequested }: { alreadyRequested: boolean }) {
  const [requested, setRequested] = useState(alreadyRequested);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();
  const { t } = useLocale();

  if (requested) {
    return (
      <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
        <Clock size={15} />
        {t("smPromotion.pending")}
      </div>
    );
  }

  function submit() {
    startTransition(async () => {
      const result = await requestSmPromotionAction();
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.success ?? t("smPromotion.requestSentToast"));
        setRequested(true);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={submit}
      disabled={isPending}
      className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-60 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
    >
      <Sparkles size={15} />
      {isPending ? t("smPromotion.requesting") : t("smPromotion.requestButton")}
    </button>
  );
}
