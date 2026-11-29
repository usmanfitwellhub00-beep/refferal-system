"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteProfileAction } from "@/actions/admin";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/ToastProvider";
import { useConfirm } from "@/components/providers/ConfirmProvider";

// Admin/owner-only permanent delete. Blocked server-side (see
// deleteProfileAction) whenever the account has people placed under it in
// the binary tree, so this never silently orphans a downline.
export function DeleteUserButton({
  userId,
  fullName,
  compact,
}: {
  userId: string;
  fullName: string;
  compact?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const confirmDialog = useConfirm();

  async function handleDelete() {
    setError(null);
    const ok = await confirmDialog(
      `Permanently delete ${fullName}'s account? This can't be undone.`,
      { variant: "danger" }
    );
    if (!ok) return;
    startTransition(async () => {
      const result = await deleteProfileAction(userId);
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else {
        toast.success(`${fullName} was deleted.`);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="danger" size={compact ? "sm" : "md"} disabled={isPending} onClick={handleDelete}>
        <Trash2 size={15} />
        Delete
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
