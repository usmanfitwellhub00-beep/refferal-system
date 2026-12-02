"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Deposit } from "@/models/Deposit";
import { Profile } from "@/models/Profile";
import { SIGNUP_DEPOSIT_AMOUNT } from "@/lib/constants";
import { uploadReceipt } from "@/lib/cloudinary";
import type { ActionState } from "@/actions/auth";
import type { PaymentMethod } from "@/types/database.types";

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024; // 5MB

export async function submitDeposit(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { userId, profile } = await getSessionProfile();

  if (!userId || !profile) {
    redirect("/login");
  }

  const paymentMethod = String(formData.get("payment_method") ?? "") as PaymentMethod;
  const accountTitle = String(formData.get("account_title") ?? "").trim();
  const accountNumber = String(formData.get("account_number") ?? "").trim();
  const trxId = String(formData.get("trx_id") ?? "").trim();
  const file = formData.get("receipt") as File | null;
  const rawAmount = Number(formData.get("amount"));

  // Role (and how many seats it buys) is never decided by how much
  // someone chooses to type into this field - that's the client's
  // explicit rule (see src/actions/accountant.ts's approveDepositAction,
  // which only grants seats when is_sm was ALREADY true beforehand).
  // Three cases here:
  let amount: number;
  if (profile.sm_promotion_max_amount) {
    // A GM whose promotion to Sale Manager was just approved (see
    // approveSmPromotionAction in src/actions/admin.ts) - capped
    // server-side so the seats this buys can never push their own GM
    // tree past the 16-level commission ceiling (src/lib/smCapacity.ts).
    // Never trust the client's own max-amount display for this.
    if (!Number.isFinite(rawAmount) || rawAmount < SIGNUP_DEPOSIT_AMOUNT) {
      return { error: `Enter an amount of at least ${SIGNUP_DEPOSIT_AMOUNT}.` };
    }
    if (rawAmount > profile.sm_promotion_max_amount) {
      return {
        error: `You can pay at most ${profile.sm_promotion_max_amount} for your current position.`,
      };
    }
    amount = Math.round(rawAmount);
  } else if (profile.is_sm) {
    // Already a Sale Manager (set directly by an admin) paying their own
    // first deposit - paying more than the standard amount buys extra
    // seats right away, same formula as a later dashboard top-up.
    amount =
      Number.isFinite(rawAmount) && rawAmount >= SIGNUP_DEPOSIT_AMOUNT
        ? Math.round(rawAmount)
        : SIGNUP_DEPOSIT_AMOUNT;
  } else {
    // A plain member or a GM (not SM): always exactly the standard
    // deposit - this used to let anyone opt into paying more to become
    // a Sale Manager on the spot, which is exactly the "role inferred
    // from payment amount" loophole the client asked to close.
    amount = SIGNUP_DEPOSIT_AMOUNT;
  }

  if (paymentMethod !== "easypaisa" && paymentMethod !== "jazzcash") {
    return { error: "Choose the method you sent the deposit from." };
  }
  if (!accountTitle || !accountNumber) {
    return { error: "Enter the account title and number you paid from." };
  }
  if (!trxId) {
    return { error: "Enter the transaction/till ID from your payment receipt." };
  }
  if (!file || file.size === 0) {
    return { error: "Attach your payment receipt/screenshot." };
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    return { error: "Receipt file must be under 5MB." };
  }

  let receiptUrl: string;
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    receiptUrl = await uploadReceipt(buffer, userId);
  } catch (err) {
    return { error: `Upload failed: ${err instanceof Error ? err.message : "unknown error"}` };
  }

  await connectToDatabase();

  // Saved onto the profile (not the deposit) so the accountant's existing
  // review screen - which already reads profile.payment_method/
  // account_title/account_number - shows it with no changes needed there.
  await Profile.updateOne(
    { _id: userId },
    {
      $set: {
        payment_method: paymentMethod,
        account_title: accountTitle,
        account_number: accountNumber,
      },
    }
  );

  await Deposit.create({
    user_id: userId,
    amount,
    receipt_proof_url: receiptUrl,
    trx_id: trxId,
    status: "pending",
  });

  revalidatePath("/onboarding/payment");
  redirect("/onboarding/payment");
}
