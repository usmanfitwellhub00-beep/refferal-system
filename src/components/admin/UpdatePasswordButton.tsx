"use client";

import { useState, useTransition } from "react";
import { KeyRound, Copy, Check } from "lucide-react";
import { regeneratePasswordAction } from "@/actions/admin";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/ToastProvider";
import { useConfirm } from "@/components/providers/ConfirmProvider";

// Small, self-contained control for EditUserDialog: there's no field to
// edit a password into (it's only ever stored hashed, never shown), so
// this is the only way to give someone a working password again -
// generates a fresh random one server-side and reveals it once, with a
// one-click copy, right where the old "New password" field used to be.
export function UpdatePasswordButton({
  userId,
  fullName,
}: {
  userId: string;
  fullName: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [newPassword, setNewPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const confirmDialog = useConfirm();

  async function handleClick() {
    setError(null);
    const ok = await confirmDialog(
      `Generate a new password for ${fullName}? Their current password stops working immediately.`
    );
    if (!ok) return;
    startTransition(async () => {
      const result = await regeneratePasswordAction(userId);
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else if (result.password) {
        setNewPassword(result.password);
        setCopied(false);
        toast.success(`${fullName}'s password was updated.`);
      }
    });
  }

  async function handleCopy() {
    if (!newPassword) return;
    try {
      await navigator.clipboard.writeText(newPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be unavailable (e.g. non-secure context) - ignore.
    }
  }

  return (
    <div className="space-y-1.5">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={isPending}
        onClick={handleClick}
      >
        <KeyRound size={13} />
        Update password
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {newPassword && (
        <div className="flex items-center gap-1.5 rounded-md border border-brand-200 bg-brand-50 px-2 py-1.5 dark:border-brand-900/40 dark:bg-brand-950/30">
          <code className="flex-1 select-all break-all text-xs font-semibold text-brand-800 dark:text-brand-300">
            {newPassword}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:text-brand-300 dark:hover:bg-brand-900/40"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      {newPassword && (
        <p className="text-[11px] text-muted-foreground">
          Copy this now - it won&apos;t be shown again after you close this dialog.
        </p>
      )}
    </div>
  );
}
