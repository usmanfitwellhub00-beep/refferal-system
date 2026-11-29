"use client";

import { useState, useTransition } from "react";
import { ArrowUpCircle, ArrowDownCircle, ShieldCheck } from "lucide-react";
import {
  promoteToAccountantAction,
  demoteAccountantAction,
  promoteToAdminAction,
  demoteAdminAction,
} from "@/actions/admin";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useConfirm } from "@/components/providers/ConfirmProvider";
import type { UserRole } from "@/types/database.types";

export function UserRoleActions({
  userId,
  role,
  isSelf,
  viewerRole,
  accountantExists,
  compact,
}: {
  userId: string;
  role: UserRole;
  isSelf: boolean;
  viewerRole: UserRole;
  // True when some OTHER account already holds the accountant role -
  // hides "Make accountant" here instead of letting it silently demote
  // whoever has it. Only one accountant at a time; demote the current
  // one first (see promoteToAccountantAction in src/actions/admin.ts,
  // which enforces this server-side too, not just here).
  accountantExists: boolean;
  compact?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { t } = useLocale();
  const toast = useToast();
  const confirmDialog = useConfirm();
  const isOwner = viewerRole === "owner";

  // Owner rows are never actionable. HR isn't managed from here. A plain
  // admin can't touch another admin (only the owner outranks admin).
  if (isSelf || role === "owner" || role === "hr" || (role === "admin" && !isOwner)) {
    return <span className="text-xs text-muted-foreground">-</span>;
  }

  async function run(
    action: () => Promise<{ error?: string }>,
    confirmMessage: string,
    successKey: Parameters<typeof t>[0],
    successVariant: "success" | "warning"
  ) {
    setError(null);
    const ok = await confirmDialog(confirmMessage, {
      variant: successVariant === "warning" ? "danger" : "default",
    });
    if (!ok) return;
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else {
        toast[successVariant](t(successKey));
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {role === "user" && !accountantExists && (
          <Button
            variant="primary"
            size={compact ? "sm" : "md"}
            disabled={isPending}
            onClick={() =>
              run(
                () => promoteToAccountantAction(userId),
                "Promote this member to accountant?",
                "toast.promotedAccountant",
                "success"
              )
            }
          >
            <ArrowUpCircle size={15} />
            Make accountant
          </Button>
        )}
        {role === "user" && isOwner && (
          <Button
            variant="secondary"
            size={compact ? "sm" : "md"}
            disabled={isPending}
            onClick={() =>
              run(
                () => promoteToAdminAction(userId),
                "Promote this member to admin?",
                "toast.promotedAdmin",
                "success"
              )
            }
          >
            <ShieldCheck size={15} />
            Make admin
          </Button>
        )}
        {role === "accountant" && (
          <Button
            variant="secondary"
            size={compact ? "sm" : "md"}
            disabled={isPending}
            onClick={() =>
              run(
                () => demoteAccountantAction(userId),
                "Remove this person's accountant access? They'll become a regular member again.",
                "toast.demotedAccountant",
                "warning"
              )
            }
          >
            <ArrowDownCircle size={15} />
            Demote
          </Button>
        )}
        {role === "admin" && isOwner && (
          <Button
            variant="secondary"
            size={compact ? "sm" : "md"}
            disabled={isPending}
            onClick={() =>
              run(
                () => demoteAdminAction(userId),
                "Remove this person's admin access? They'll become a regular member again.",
                "toast.demotedAdmin",
                "warning"
              )
            }
          >
            <ArrowDownCircle size={15} />
            Demote
          </Button>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
