"use client";

import { createPortal } from "react-dom";
import { useActionState, useEffect, useState } from "react";
import { Sparkles, Upload, X } from "lucide-react";
import { submitSmTopupDeposit } from "@/actions/dashboard";
import type { ActionState } from "@/actions/auth";
import { Field, Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { PaymentInstructions } from "@/components/onboarding/PaymentInstructions";
import { useToast } from "@/components/providers/ToastProvider";
import { SIGNUP_DEPOSIT_AMOUNT } from "@/lib/constants";
import type { PaymentMethod } from "@/types/database.types";

const initialState: ActionState = {};
const SELECT_CLASSES =
  "block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";

// Lets an EXISTING Sale Manager pay extra, any time, to add more seats -
// see submitSmTopupDeposit in src/actions/dashboard.ts. Only ever
// rendered for a profile that's already is_sm (see dashboard/page.tsx) -
// becoming a Sale Manager in the first place now goes through an
// admin-approved request instead (see requestSmPromotionAction in
// src/actions/salesManager.ts), never a self-serve payment here. Same
// review queue as a normal deposit; seats land once staff approve it.
export function SmTopupDialog({ seatsRemaining }: { seatsRemaining: number }) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(submitSmTopupDeposit, initialState);
  const toast = useToast();
  const [method, setMethod] = useState<PaymentMethod | "">("easypaisa");
  const [amount, setAmount] = useState(SIGNUP_DEPOSIT_AMOUNT * 2);

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) toast.success(state.success);
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
      >
        <Sparkles size={15} />
        Add more seats
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto p-4">
            <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
            <div className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl dark:border-white/10 dark:bg-card">
              <div className="mb-4 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      Add more seats
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Pay more than {SIGNUP_DEPOSIT_AMOUNT} to add that many extra members
                      directly, no link or payment needed from them.
                    </p>
                  </div>
                </div>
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
                <Field label="Payment method" htmlFor="sm_payment_method">
                  <select
                    id="sm_payment_method"
                    name="payment_method"
                    required
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    className={SELECT_CLASSES}
                  >
                    <option value="" disabled>
                      Select a method
                    </option>
                    <option value="easypaisa">Easypaisa</option>
                    <option value="jazzcash">JazzCash</option>
                  </select>
                </Field>

                {method && <PaymentInstructions method={method} amount={amount} />}

                <Field label="Amount" htmlFor="sm_amount">
                  <Input
                    id="sm_amount"
                    name="amount"
                    type="number"
                    min={SIGNUP_DEPOSIT_AMOUNT + 1000}
                    step={1000}
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value) || 0)}
                  />
                  {amount > SIGNUP_DEPOSIT_AMOUNT && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Grants {Math.max(0, Math.floor(amount / SIGNUP_DEPOSIT_AMOUNT) - 1)} extra
                      seat(s) once approved.
                    </p>
                  )}
                </Field>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Account title" htmlFor="sm_account_title">
                    <Input id="sm_account_title" name="account_title" required />
                  </Field>
                  <Field label="Account number" htmlFor="sm_account_number">
                    <Input id="sm_account_number" name="account_number" required />
                  </Field>
                </div>

                <Field label="Transaction / Till ID" htmlFor="sm_trx_id">
                  <Input id="sm_trx_id" name="trx_id" required placeholder="e.g. TRX-4821xxxx" />
                </Field>

                <Field label="Receipt / screenshot" htmlFor="sm_receipt">
                  <input
                    id="sm_receipt"
                    name="receipt"
                    type="file"
                    accept="image/*,application/pdf"
                    required
                    className="block w-full text-sm text-slate-600 file:me-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-slate-700"
                  />
                </Field>

                {state.error && <p className="text-sm text-red-600">{state.error}</p>}
                {state.success && <p className="text-sm text-emerald-600">{state.success}</p>}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
                  >
                    <X size={15} />
                    {state.success ? "Close" : "Cancel"}
                  </button>
                  <SubmitButton pendingLabel="Submitting...">
                    <Upload size={15} />
                    Submit
                  </SubmitButton>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
