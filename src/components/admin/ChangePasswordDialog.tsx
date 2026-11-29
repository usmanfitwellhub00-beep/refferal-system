"use client";

import { createPortal } from "react-dom";
import { useActionState, useEffect, useState } from "react";
import { KeyRound, Save, X } from "lucide-react";
import { changePassword, type ActionState } from "@/actions/auth";
import { Field, Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { cx } from "@/lib/utils";

const initialState: ActionState = {};

const DEFAULT_TRIGGER_CLASSES =
  "inline-flex items-center gap-2 rounded-full border border-border bg-muted px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted";

// Self-contained trigger + modal (same pattern as UserDetailsDialog) so it
// can be dropped into the desktop header as a pill, or into the mobile
// account menu as a full-width row, via triggerClassName.
export function ChangePasswordDialog({ triggerClassName }: { triggerClassName?: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(changePassword, initialState);
  const { t } = useLocale();
  const toast = useToast();

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) {
      toast.success(state.success);
      const timer = setTimeout(() => setOpen(false), 1200);
      return () => clearTimeout(timer);
    }
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cx(DEFAULT_TRIGGER_CLASSES, triggerClassName)}
      >
        <KeyRound size={15} />
        {t("common.changePassword")}
      </button>

      {open &&
        createPortal(
        <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl dark:border-white/10 dark:bg-card">
            <div className="mb-4 flex items-start justify-between">
              <h3 className="text-lg font-semibold text-foreground">Change password</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form action={formAction} className="space-y-4">
              <Field label="Current password" htmlFor="current_password">
                <Input
                  id="current_password"
                  name="current_password"
                  type="password"
                  required
                  autoComplete="current-password"
                />
              </Field>
              <Field label="New password" htmlFor="new_password">
                <Input
                  id="new_password"
                  name="new_password"
                  type="password"
                  required
                  autoComplete="new-password"
                />
              </Field>
              <Field label="Confirm new password" htmlFor="confirm_password">
                <Input
                  id="confirm_password"
                  name="confirm_password"
                  type="password"
                  required
                  autoComplete="new-password"
                />
              </Field>

              {state.error && <p className="text-sm text-red-600">{state.error}</p>}
              {state.success && <p className="text-sm text-emerald-600">{state.success}</p>}

              <SubmitButton className="w-full" pendingLabel="Updating...">
                <Save size={15} />
                Update password
              </SubmitButton>
            </form>
          </div>
        </div>
          ,
          document.body
        )}
    </>
  );
}
