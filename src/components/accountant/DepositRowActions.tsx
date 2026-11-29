"use client";

import { useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import { approveDepositAction, rejectDepositAction } from "@/actions/accountant";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useConfirm } from "@/components/providers/ConfirmProvider";

export function DepositRowActions({ depositId }: { depositId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { t } = useLocale();
  const toast = useToast();
  const confirmDialog = useConfirm();

  function handleApprove() {
    setError(null);
    startTransition(async () => {
      const result = await approveDepositAction(depositId);
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else {
        toast.success(t("toast.depositApproved"));
      }
    });
  }

  async function handleReject() {
    setError(null);
    const ok = await confirmDialog(t("deposits.rejectConfirm"), { variant: "danger" });
    if (!ok) return;
    startTransition(async () => {
      const result = await rejectDepositAction(depositId);
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else {
        toast.warning(t("toast.depositRejected"));
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <Button variant="primary" disabled={isPending} onClick={handleApprove}>
          <Check size={15} />
          {t("common.approve")}
        </Button>
        <Button variant="danger" disabled={isPending} onClick={handleReject}>
          <X size={15} />
          {t("common.reject")}
        </Button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
