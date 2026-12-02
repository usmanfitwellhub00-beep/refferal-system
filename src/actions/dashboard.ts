"use server";

import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/mongodb";
import { ReferralLink } from "@/models/ReferralLink";
import { Deposit } from "@/models/Deposit";
import { getSessionProfile } from "@/lib/auth";
import { uploadReceipt } from "@/lib/cloudinary";
import { SIGNUP_DEPOSIT_AMOUNT } from "@/lib/constants";
import { REFERRAL_LINK_LIFETIME_MS, isUsedLinkOrphaned } from "@/lib/referralLinks";
import type { ActionState } from "@/actions/auth";
import type { PaymentMethod, WingSide } from "@/types/database.types";

export interface RpcActionState {
  error?: string;
}

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024; // 5MB

// Lets the link owner (GM or plain member, whoever is signed in) replace
// their OWN wing link in either of two safe cases: it timed out unused
// (the wing slot was never filled), or it WAS used but the member who
// used it has since been fully deleted (see deleteProfileAction in
// src/actions/admin.ts) - isUsedLinkOrphaned() confirms the wing's
// BinaryTreeNode child is actually gone before allowing this, so a link
// still backing a live member can never be regenerated this way; the
// tree allows only one direct child per wing, so that slot stays
// permanently filled for as long as that member exists.
export async function regenerateReferralLinkAction(wing: WingSide): Promise<RpcActionState> {
  const { userId } = await getSessionProfile();
  if (!userId) {
    return { error: "Not authorized" };
  }

  await connectToDatabase();

  const link = await ReferralLink.findOne({ owner_id: userId, wing });
  if (!link) {
    return { error: "This link has not been generated yet." };
  }

  const timedOutUnused = Boolean(
    !link.is_expired && link.uses_count === 0 && link.expires_at && new Date() > link.expires_at
  );
  const usedButOrphaned =
    !timedOutUnused && (await isUsedLinkOrphaned(userId, wing, link));

  if (!timedOutUnused && !usedButOrphaned) {
    if (link.is_expired || link.uses_count >= 1) {
      return { error: "This link has already been used and cannot be regenerated." };
    }
    return { error: "This link is still active." };
  }

  link.uses_count = 0;
  link.is_expired = false;
  link.expires_at = new Date(Date.now() + REFERRAL_LINK_LIFETIME_MS);
  await link.save();

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/links");

  return {};
}

// Lets an ALREADY ACTIVE Sale Manager submit a second, bigger deposit to
// add more seats on top of what they already have - same review queue as
// any other deposit (see approveDepositAction in src/actions/accountant.ts,
// which clamps the extra seats this grants to this person's own
// structural 16-level cap - see src/lib/smCapacity.ts - and skips the
// welcome-bonus wallet credit since the profile is already active).
// Becoming a Sale Manager in the first place is a separate,
// admin-approved request (see requestSmPromotionAction in
// src/actions/salesManager.ts), never this path. Reuses the exact same
// receipt-upload mechanics as the onboarding payment form (see
// submitDeposit in src/actions/deposits.ts).
export async function submitSmTopupDeposit(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { userId, profile } = await getSessionProfile();
  if (!userId || !profile) {
    return { error: "Not authorized." };
  }
  if (profile.status !== "active") {
    return { error: "Your account isn't active yet." };
  }
  // Becoming a Sale Manager in the first place now only happens through
  // an admin-approved request (see requestSmPromotionAction in
  // src/actions/salesManager.ts) - this top-up path is for an EXISTING
  // SM adding more seats, never a way to become one by paying more here.
  if (!profile.is_sm) {
    return { error: "Only a Sale Manager can add extra seats." };
  }

  const paymentMethod = String(formData.get("payment_method") ?? "") as PaymentMethod;
  const accountTitle = String(formData.get("account_title") ?? "").trim();
  const accountNumber = String(formData.get("account_number") ?? "").trim();
  const trxId = String(formData.get("trx_id") ?? "").trim();
  const file = formData.get("receipt") as File | null;
  const rawAmount = Number(formData.get("amount"));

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
  if (!Number.isFinite(rawAmount) || rawAmount <= SIGNUP_DEPOSIT_AMOUNT) {
    return { error: `Enter an amount greater than ${SIGNUP_DEPOSIT_AMOUNT} to gain extra seats.` };
  }

  let receiptUrl: string;
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    receiptUrl = await uploadReceipt(buffer, userId);
  } catch (err) {
    return { error: `Upload failed: ${err instanceof Error ? err.message : "unknown error"}` };
  }

  await connectToDatabase();
  await Deposit.create({
    user_id: userId,
    amount: Math.round(rawAmount),
    receipt_proof_url: receiptUrl,
    trx_id: trxId,
    status: "pending",
  });

  revalidatePath("/dashboard/profile");
  return { success: "Submitted - your extra seats will be added once this is approved." };
}
