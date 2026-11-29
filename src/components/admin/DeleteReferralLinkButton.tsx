"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteExpiredReferralLinkAction } from "@/actions/admin";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useConfirm } from "@/components/providers/ConfirmProvider";

// Only ever rendered next to a link the server has already confirmed is
// stale (unused + expired) - deletion is always this explicit admin click,
// never automatic, per "get deleted permanantly from the system by admin
// approvel".
export function DeleteReferralLinkButton({ linkId }: { linkId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { t } = useLocale();
  const toast = useToast();
  const confirmDialog = useConfirm();

  async function handleDelete() {
    setError(null);
    const ok = await confirmDialog(
      "Permanently delete this expired, never-used referral link?",
      { variant: "danger" }
    );
    if (!ok) return;
    startTransition(async () => {
      const result = await deleteExpiredReferralLinkAction(linkId);
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else {
        toast.warning(t("toast.referralLinkDeleted"));
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="secondary" disabled={isPending} onClick={handleDelete}>
        <Trash2 size={13} />
        Delete
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
