"use server";

import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { Deposit } from "@/models/Deposit";
import { Profile } from "@/models/Profile";
import { Wallet } from "@/models/Wallet";
import { ReferralLink } from "@/models/ReferralLink";
import { getSessionProfile, isStaffRole } from "@/lib/auth";
import { makeReferralCode, REFERRAL_LINK_LIFETIME_MS } from "@/lib/referralLinks";

export interface RpcActionState {
  error?: string;
}



// Mirrors approve_deposit() from supabase/migrations/0002_referral_system.sql
// (the version that also creates the two referral_links rows on
// activation): marks the deposit approved, activates the profile, credits
// the wallet +1000, generates a referral_code if missing, and creates the
// left/right referral_links rows - all inside one transaction, same
// atomicity guarantee as the Postgres security-definer function.
export async function approveDepositAction(depositId: string): Promise<RpcActionState> {
  const { userId: viewerId, profile: me } = await getSessionProfile();
  if (!me || !isStaffRole(me.role)) {
    return { error: "Not authorized" };
  }

  await connectToDatabase();
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const deposit = await Deposit.findById(depositId, null, { session });
      if (!deposit) throw new Error("Deposit not found");
      if (deposit.status !== "pending") throw new Error("Deposit already processed");

      deposit.status = "approved";
      deposit.verified_by = viewerId;
      deposit.verified_at = new Date();
      await deposit.save({ session });

      await Profile.updateOne(
        { _id: deposit.user_id },
        { $set: { status: "active" } },
        { session }
      );

      await Wallet.updateOne(
        { user_id: deposit.user_id },
        {
          $inc: { main_balance: 1000, total_earned: 1000 },
          $setOnInsert: { withdrawable_balance: 0 },
        },
        { upsert: true, session }
      );

      const target = await Profile.findById(deposit.user_id, null, { session });
      if (target && !target.referral_code) {
        const code = makeReferralCode(target._id.toString());
        target.referral_code = code;
        // From now on this code - shown to the member on their dashboard -
        // IS their password for the one-field Member Login screen; their
        // original registration password stops working.
        target.password_hash = await bcrypt.hash(code, 10);
        await target.save({ session });
      }

      const linkExpiresAt = new Date(Date.now() + REFERRAL_LINK_LIFETIME_MS);
      await ReferralLink.updateOne(
        { owner_id: deposit.user_id, wing: "left" },
        { $setOnInsert: { uses_count: 0, is_expired: false, expires_at: linkExpiresAt } },
        { upsert: true, session }
      );
      await ReferralLink.updateOne(
        { owner_id: deposit.user_id, wing: "right" },
        { $setOnInsert: { uses_count: 0, is_expired: false, expires_at: linkExpiresAt } },
        { upsert: true, session }
      );
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not approve deposit" };
  } finally {
    await session.endSession();
  }

  revalidatePath("/accountant");
  return {};
}

// Mirrors reject_deposit().
export async function rejectDepositAction(depositId: string): Promise<RpcActionState> {
  const { userId: viewerId, profile: me } = await getSessionProfile();
  if (!me || !isStaffRole(me.role)) {
    return { error: "Not authorized" };
  }

  await connectToDatabase();

  const deposit = await Deposit.findById(depositId);
  if (!deposit) return { error: "Deposit not found" };
  if (deposit.status !== "pending") return { error: "Deposit already processed" };

  deposit.status = "rejected";
  deposit.verified_by = viewerId;
  deposit.verified_at = new Date();
  await deposit.save();

  await Profile.updateOne({ _id: deposit.user_id }, { $set: { status: "rejected" } });

  revalidatePath("/accountant");
  return {};
}
