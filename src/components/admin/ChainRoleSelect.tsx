"use client";

import { useState, useTransition } from "react";
import { Check, Copy } from "lucide-react";
import { updateChainRoleAction } from "@/actions/admin";
import { Label } from "@/components/ui/Input";
import { useToast } from "@/components/providers/ToastProvider";
import { useConfirm } from "@/components/providers/ConfirmProvider";

const SELECT_CLASSES =
  "block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";

// Lets an admin/owner change ANY existing account's GM/Sale Manager
// status at any time, separate from their employee role - see
// updateChainRoleAction in src/actions/admin.ts for the mutual-
// exclusivity and safety rules (an existing downline member can't be
// converted this way - only an existing root or a staff-only account
// with no chain position yet).
export function ChainRoleSelect({
  userId,
  fullName,
  isGm,
  isSm,
}: {
  userId: string;
  fullName: string;
  isGm: boolean;
  isSm: boolean;
}) {
  const initial = isSm ? "sm" : isGm ? "gm" : "none";
  const [value, setValue] = useState(initial);
  const [isPending, startTransition] = useTransition();
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const confirmDialog = useConfirm();

  async function handleChange(next: string) {
    const ok = await confirmDialog(
      next === "none"
        ? `Remove ${fullName}'s GM/Sale Manager status?`
        : `Make ${fullName} a ${next === "gm" ? "GM" : "Sale Manager"}?`
    );
    if (!ok) return;
    const previous = value;
    setValue(next);
    setCode(null);
    startTransition(async () => {
      const result = await updateChainRoleAction(userId, next);
      if (result.error) {
        toast.error(result.error);
        setValue(previous);
      } else {
        toast.success(result.success ?? "Updated.");
        if (result.code) setCode(result.code);
      }
    });
  }

  async function copyCode() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be unavailable - ignore.
    }
  }

  return (
    <div>
      <Label htmlFor="chain_role_select">GM / Sale Manager</Label>
      <select
        id="chain_role_select"
        value={value}
        disabled={isPending}
        onChange={(e) => handleChange(e.target.value)}
        className={SELECT_CLASSES}
      >
        <option value="none">None</option>
        <option value="gm">GM</option>
        <option value="sm">Sale Manager</option>
      </select>
      {code && (
        <div className="mt-1.5 flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1.5 dark:border-emerald-900/40 dark:bg-emerald-950/30">
          <code className="flex-1 select-all break-all text-xs font-semibold text-emerald-800 dark:text-emerald-400">
            {code}
          </code>
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:text-emerald-400 dark:hover:bg-emerald-900/40"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      {code && (
        <p className="mt-1 text-[11px] text-muted-foreground">
          New login code - copy this now, it won&apos;t be shown again.
        </p>
      )}
    </div>
  );
}
