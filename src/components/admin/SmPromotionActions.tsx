"use client";

import { useTransition } from "react";
import { Check, X } from "lucide-react";
import { approveSmPromotionAction, rejectSmPromotionAction } from "@/actions/admin";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/ToastProvider";

// Admin-facing review controls for a GM's pending "promote me to Sale
// Manager" request (see requestSmPromotionAction in
// src/actions/salesManager.ts). Only rendered when row.sm_promotion_requested
// is true (see admin/users/page.tsx). Approving converts the account to
// SM and blocks their dashboard behind a capped payment screen again (see
// approveSmPromotionAction in src/actions/admin.ts); rejecting leaves
// them exactly the active GM they already were.
export function SmPromotionActions({ userId, compact }: { userId: string; compact?: boolean }) {
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function approve() {
    startTransition(async () => {
      const result = await approveSmPromotionAction(userId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Approved - they'll be asked to pay the capped amount on next login.");
      }
    });
  }

  function reject() {
    startTransition(async () => {
      const result = await rejectSmPromotionAction(userId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Request rejected.");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
        SM requested
      </span>
      <Button variant="secondary" size={compact ? "sm" : "md"} disabled={isPending} onClick={approve}>
        <Check size={14} />
        Approve
      </Button>
      <Button variant="ghost" size={compact ? "sm" : "md"} disabled={isPending} onClick={reject}>
        <X size={14} />
        Reject
      </Button>
    </div>
  );
}
