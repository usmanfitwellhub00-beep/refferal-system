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
  const { userId } = await getSessionProfile();

  if (!userId) {
    redirect("/login");
  }

  const paymentMethod = String(formData.get("payment_method") ?? "") as PaymentMethod;
  const accountTitle = String(formData.get("account_title") ?? "").trim();
  const accountNumber = String(formData.get("account_number") ?? "").trim();
  const trxId = String(formData.get("trx_id") ?? "").trim();
  const file = formData.get("receipt") as File | null;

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
    amount: SIGNUP_DEPOSIT_AMOUNT,
    receipt_proof_url: receiptUrl,
    trx_id: trxId,
    status: "pending",
  });

  revalidatePath("/onboarding/payment");
  redirect("/onboarding/payment");
}
