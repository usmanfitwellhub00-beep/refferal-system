"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { registerUser, type ActionState } from "@/actions/auth";
import { Field, Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useToast } from "@/components/providers/ToastProvider";
import type { WingSide } from "@/types/database.types";

const initialState: ActionState = {};

// Auto-inserts the 5-7-1 dashes as the person types digits, so they never
// have to type "-" themselves - this IS the format the server expects
// (CNIC_RE in src/actions/auth.ts), so what is submitted is exactly what
// is shown.
function formatCnic(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 13);
  const parts = [digits.slice(0, 5), digits.slice(5, 12), digits.slice(12, 13)].filter(Boolean);
  return parts.join("-");
}

// Same idea for the phone field, formatted for readability as the person
// types (0300-1234567). The dash is display-only: the raw 11 digits
// (no dash) are what actually get submitted, via the hidden input below,
// so every existing phone-based lookup (login, duplicate checks) keeps
// working against the plain digit string it already expects.
function formatPhoneDisplay(digits: string): string {
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)}-${digits.slice(4)}`;
}

// Kept deliberately short - just enough to create an account and sign
// back in. Everything else (gender, email, city, WhatsApp, address,
// profile picture) is asked for later, step by step, on the "complete
// your profile" page the member sees right after their deposit is
// approved (see ProfileCompletionForm.tsx) - and the payment details
// (method/account paid from) move to the deposit-upload step itself (see
// ReceiptUploadForm.tsx), where they belong together with the receipt and
// transaction ID.
export function RegisterForm({
  refId = null,
  wing = null,
}: {
  refId?: string | null;
  wing?: WingSide | null;
}) {
  const [state, formAction] = useActionState(registerUser, initialState);
  const toast = useToast();
  const hasLink = Boolean(refId && wing);
  const [cnic, setCnic] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) toast.success(state.success);
  }, [state]);

  if (state.success) {
    return (
      <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-800">
        {state.success}{" "}
        <Link href="/login" className="font-medium underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {hasLink && (
        <>
          <input type="hidden" name="ref" value={refId!} />
          <input type="hidden" name="wing" value={wing!} />
          <div className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
            You&apos;re joining the <span className="font-medium capitalize">{wing}</span> wing
            of your inviter&apos;s team.
          </div>
        </>
      )}

      <Field label="Full name" htmlFor="full_name">
        <Input id="full_name" name="full_name" required autoComplete="name" />
      </Field>

      <Field label="CNIC" htmlFor="cnic">
        <Input
          id="cnic"
          name="cnic"
          value={cnic}
          onChange={(e) => setCnic(formatCnic(e.target.value))}
          inputMode="numeric"
          pattern="\d{5}-\d{7}-\d{1}"
          maxLength={15}
          title="Format: 12345-1234567-1"
          placeholder="12345-1234567-1"
          autoComplete="off"
          required
        />
      </Field>

      <Field label="WhatsApp Number" htmlFor="phone_display">
        <Input
          id="phone_display"
          value={formatPhoneDisplay(phoneDigits)}
          onChange={(e) => setPhoneDigits(e.target.value.replace(/\D/g, "").slice(0, 11))}
          type="tel"
          inputMode="numeric"
          maxLength={12}
          title="11 digits starting with 0, e.g. 0300-1234567"
          placeholder="0300-1234567"
          required
          autoComplete="tel"
        />
        <input type="hidden" name="phone" value={phoneDigits} />
      </Field>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <SubmitButton className="w-full" pendingLabel="Creating account...">
        <UserPlus size={15} />
        Create account
      </SubmitButton>

      <p className="text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-slate-900 underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
