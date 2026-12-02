import { PAYMENT_ACCOUNTS, SIGNUP_DEPOSIT_AMOUNT } from "@/lib/constants";
import { formatPKR } from "@/lib/utils";
import type { PaymentMethod } from "@/types/database.types";

export function PaymentInstructions({
  method,
  amount = SIGNUP_DEPOSIT_AMOUNT,
}: {
  method: PaymentMethod;
  amount?: number;
}) {
  const account = PAYMENT_ACCOUNTS[method];

  return (
    <div className="rounded-md bg-slate-50 p-4 text-sm text-slate-700">
      <p className="mb-3">
        Send <span className="font-semibold">{formatPKR(amount)}</span> to
        the account below via {account.label}, then upload your receipt or
        transaction ID for verification.
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-slate-500">Method</dt>
        <dd className="font-medium">{account.label}</dd>
        <dt className="text-slate-500">Account title</dt>
        <dd className="font-medium">{account.title}</dd>
        <dt className="text-slate-500">Account number</dt>
        <dd className="font-medium">{account.number}</dd>
      </dl>
    </div>
  );
}
