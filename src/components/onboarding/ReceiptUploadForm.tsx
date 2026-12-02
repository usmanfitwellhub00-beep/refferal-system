"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Upload, ExternalLink } from "lucide-react";
import { submitDeposit } from "@/actions/deposits";
import type { ActionState } from "@/actions/auth";
import { Field, Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useToast } from "@/components/providers/ToastProvider";
import { PaymentInstructions } from "@/components/onboarding/PaymentInstructions";
import { SIGNUP_DEPOSIT_AMOUNT } from "@/lib/constants";
import { formatPKR } from "@/lib/utils";
import type { PaymentMethod } from "@/types/database.types";

const initialState: ActionState = {};

const SELECT_CLASSES =
  "block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";

// Payment method/account title/account number used to live on the
// registration form - they're collected HERE instead now, right alongside
// the receipt and transaction ID, since that's the moment they actually
// matter: which of our accounts to pay, and which of the member's own
// accounts the accountant should expect the sender's name to match.
// Picking a method updates PaymentInstructions live, so the right
// account to pay shows immediately instead of defaulting to one.
export function ReceiptUploadForm({
  fixedAmount = false,
  maxAmount,
}: {
  // true for a plain member or a GM (not SM): the amount field is locked
  // to the standard deposit - role and seats are never decided by what
  // someone chooses to type here (see submitDeposit in
  // src/actions/deposits.ts).
  fixedAmount?: boolean;
  // Set only for a GM whose promotion to Sale Manager was just approved
  // (see sm_promotion_max_amount in Profile.ts) - caps how much more
  // they're allowed to pay so the seats it buys can never push their own
  // GM tree past the 16-level commission ceiling.
  maxAmount?: number;
}) {
  const [state, formAction] = useActionState(submitDeposit, initialState);
  const toast = useToast();
  const [method, setMethod] = useState<PaymentMethod | "">("easypaisa");
  const [amount, setAmount] = useState(
    fixedAmount ? SIGNUP_DEPOSIT_AMOUNT : Math.min(maxAmount ?? Infinity, SIGNUP_DEPOSIT_AMOUNT)
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  // Revoke the previous object URL whenever a new file is picked (or the
  // component unmounts) - object URLs otherwise leak for the page's life.
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    if (selected) {
      const url = URL.createObjectURL(selected);
      previewUrlRef.current = url;
      setPreviewUrl(url);
      setFileName(selected.name);
    } else {
      previewUrlRef.current = null;
      setPreviewUrl(null);
      setFileName(null);
    }
  }

  return (
    <form action={formAction} className="space-y-4">
      <Field label="Payment method" htmlFor="payment_method">
        <select
          id="payment_method"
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

      <Field label="Amount" htmlFor="amount">
        {fixedAmount ? (
          <>
            <Input id="amount" type="number" value={SIGNUP_DEPOSIT_AMOUNT} readOnly disabled />
            <input type="hidden" name="amount" value={SIGNUP_DEPOSIT_AMOUNT} />
          </>
        ) : (
          <Input
            id="amount"
            name="amount"
            type="number"
            min={SIGNUP_DEPOSIT_AMOUNT}
            max={maxAmount}
            step={1000}
            required
            value={amount}
            onChange={(e) => {
              const next = Math.max(SIGNUP_DEPOSIT_AMOUNT, Number(e.target.value) || SIGNUP_DEPOSIT_AMOUNT);
              setAmount(maxAmount ? Math.min(next, maxAmount) : next);
            }}
          />
        )}
        {!fixedAmount && maxAmount && (
          <div className="mt-1.5 space-y-1 rounded-md bg-amber-50 p-2.5 dark:bg-amber-950/30">
            <p className="text-xs text-amber-800 dark:text-amber-300">
              The most you can pay right now is {formatPKR(maxAmount)}, based on your current
              position - this keeps your network from ever exceeding the 16-level limit.
            </p>
            <p dir="rtl" lang="ur" className="urdu-paragraph text-xs text-amber-800 dark:text-amber-300">
              آپ اس وقت زیادہ سے زیادہ {formatPKR(maxAmount)} ادا کر سکتے ہیں، آپ کی موجودہ پوزیشن کی بنیاد
              پر - یہ آپ کے نیٹ ورک کو 16 سطحوں کی حد سے تجاوز کرنے سے روکتا ہے۔
            </p>
          </div>
        )}
        {!fixedAmount && amount > SIGNUP_DEPOSIT_AMOUNT && (
          <p className="mt-1 text-xs text-muted-foreground">
            Paying {formatPKR(amount)} grants {Math.floor(amount / SIGNUP_DEPOSIT_AMOUNT) - 1} extra
            seats once approved - you can add that many more people directly, with no referral
            link or payment needed from them.
          </p>
        )}
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Account title" htmlFor="account_title">
          <Input
            id="account_title"
            name="account_title"
            required
            placeholder="Whose account you paid from"
          />
        </Field>

        <Field label="Account number" htmlFor="account_number">
          <Input id="account_number" name="account_number" required />
        </Field>
      </div>

      <Field label="Transaction / Till ID" htmlFor="trx_id">
        <Input
          id="trx_id"
          name="trx_id"
          required
          placeholder="e.g. TRX-4821xxxx"
          title="Enter the transaction/till ID shown on your payment receipt"
        />
      </Field>

      <Field label="Receipt / screenshot" htmlFor="receipt">
        <input
          id="receipt"
          name="receipt"
          type="file"
          accept="image/*,application/pdf"
          required
          onChange={handleFileChange}
          className="block w-full text-sm text-slate-600 file:me-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-slate-700"
        />
        {previewUrl && fileName && (
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 underline underline-offset-2 hover:text-brand-800"
          >
            <ExternalLink size={14} />
            {fileName} - open in new tab
          </a>
        )}
      </Field>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <SubmitButton className="w-full" pendingLabel="Submitting...">
        <Upload size={15} />
        Submit for verification
      </SubmitButton>
    </form>
  );
}
