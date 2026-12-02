"use client";

import { useState, useTransition } from "react";
import { Check, Copy } from "lucide-react";
import { updateEmployeeRoleAction } from "@/actions/admin";
import { Label } from "@/components/ui/Input";
import { useToast } from "@/components/providers/ToastProvider";
import { useConfirm } from "@/components/providers/ConfirmProvider";
import type { UserRole } from "@/types/database.types";

const SELECT_CLASSES =
  "block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";

// Lets an admin/owner change ANY existing account's employee role at any
// time - assign one, change between roles, or unassign back to a plain
// member - see updateEmployeeRoleAction in src/actions/admin.ts. Applies
// immediately on change (a confirm prompt first), independent of the
// rest of EditUserDialog's form.
export function EmployeeRoleSelect({
  userId,
  fullName,
  currentRole,
  canCreateAdmin,
}: {
  userId: string;
  fullName: string;
  currentRole: UserRole;
  canCreateAdmin: boolean;
}) {
  const [role, setRole] = useState<string>(currentRole);
  const [isPending, startTransition] = useTransition();
  const [password, setPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const confirmDialog = useConfirm();

  async function handleChange(next: string) {
    const ok = await confirmDialog(
      next === "user"
        ? `Remove ${fullName}'s employee access? They'll become a regular member.`
        : `Change ${fullName}'s role to ${next}?`
    );
    if (!ok) return;
    const previous = role;
    setRole(next);
    setPassword(null);
    startTransition(async () => {
      const result = await updateEmployeeRoleAction(userId, next);
      if (result.error) {
        toast.error(result.error);
        setRole(previous);
      } else {
        toast.success(result.success ?? "Updated.");
        if (result.password) setPassword(result.password);
      }
    });
  }

  async function copyPassword() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be unavailable - ignore.
    }
  }

  return (
    <div>
      <Label htmlFor="employee_role_select">Employee role</Label>
      <select
        id="employee_role_select"
        value={role}
        disabled={isPending}
        onChange={(e) => handleChange(e.target.value)}
        className={SELECT_CLASSES}
      >
        <option value="user">None - not an employee</option>
        <option value="accountant">Accountant</option>
        <option value="hr">HR</option>
        {canCreateAdmin && <option value="admin">Admin</option>}
      </select>
      {password && (
        <div className="mt-1.5 flex items-center gap-1.5 rounded-md border border-brand-200 bg-brand-50 px-2 py-1.5 dark:border-brand-900/40 dark:bg-brand-950/30">
          <code className="flex-1 select-all break-all text-xs font-semibold text-brand-800 dark:text-brand-300">
            {password}
          </code>
          <button
            type="button"
            onClick={copyPassword}
            className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:text-brand-300 dark:hover:bg-brand-900/40"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      {password && (
        <p className="mt-1 text-[11px] text-muted-foreground">
          New password - copy this now, it won&apos;t be shown again.
        </p>
      )}
    </div>
  );
}
