"use server";

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { BinaryTreeNode } from "@/models/BinaryTreeNode";
import { ReferralLink } from "@/models/ReferralLink";
import { Wallet } from "@/models/Wallet";
import { getSessionProfile } from "@/lib/auth";
import { processPairCommissions } from "@/lib/commission";
import { makeSmSeatCode, REFERRAL_LINK_LIFETIME_MS } from "@/lib/referralLinks";
import type { WingSide } from "@/types/database.types";

const CNIC_RE = /^\d{5}-\d{7}-\d{1}$/;
const PHONE_RE = /^0\d{10}$/;

export interface OpenSmSlot {
  parentUserId: string;
  parentLabel: string;
  wing: WingSide;
  depthLevel: number;
}

// Every open wing across a Sale Manager's own prepaid subtree - the SM
// themselves plus everyone THEY directly placed (added_by_sm_id === their
// id) - never anyone that subtree brought in organically via a normal
// referral link, and never anyone else's downline. One entry per open
// wing, so the "place under" picker on the Add Member form is a single
// flat dropdown rather than a two-step node-then-wing picker.
export async function getOpenSmSlots(): Promise<OpenSmSlot[]> {
  const { userId, profile } = await getSessionProfile();
  if (!userId || !profile?.is_sm) return [];

  await connectToDatabase();

  const descendants = await Profile.find(
    { added_by_sm_id: userId },
    "full_name sm_seat_number"
  ).lean();

  const candidateIds = [userId, ...descendants.map((d) => d._id.toString())];
  const labelById = new Map<string, string>([[userId, `${profile.full_name} (you)`]]);
  for (const d of descendants) {
    labelById.set(
      d._id.toString(),
      `${d.full_name as string}${d.sm_seat_number ? ` (seat ${d.sm_seat_number})` : ""}`
    );
  }

  const nodes = await BinaryTreeNode.find({ user_id: { $in: candidateIds } }).lean();
  const nodeByUserId = new Map(nodes.map((n) => [n.user_id.toString(), n]));

  const childDocs = await BinaryTreeNode.find({ parent_id: { $in: candidateIds } }).lean();
  const filledWings = new Set(
    childDocs.map((c) => `${c.parent_id!.toString()}:${c.wing}`)
  );

  const slots: OpenSmSlot[] = [];
  for (const id of candidateIds) {
    const node = nodeByUserId.get(id);
    if (!node) continue; // shouldn't happen, but skip rather than crash
    for (const wing of ["left", "right"] as WingSide[]) {
      if (!filledWings.has(`${id}:${wing}`)) {
        slots.push({
          parentUserId: id,
          parentLabel: labelById.get(id) ?? "Unknown",
          wing,
          depthLevel: node.depth_level as number,
        });
      }
    }
  }

  slots.sort((a, b) => a.depthLevel - b.depthLevel || a.wing.localeCompare(b.wing));
  return slots;
}

export interface AddPrepaidMemberState {
  error?: string;
  success?: string;
  code?: string;
}

// The Sale Manager equivalent of registerUserInDb + approveDepositAction
// combined into one step: no referral link, no deposit of their own to
// approve - the SM already paid for this seat up front. Placement,
// commission cascade and the new member's own forward referral links all
// reuse the exact same mechanics as a normal registration, just entered
// directly by the SM instead of by the new member clicking a link.
export async function addPrepaidMemberAction(
  _prevState: AddPrepaidMemberState,
  formData: FormData
): Promise<AddPrepaidMemberState> {
  const { userId: smId, profile: sm } = await getSessionProfile();
  if (!smId || !sm?.is_sm) {
    return { error: "Not authorized." };
  }
  if (sm.sm_seats_remaining <= 0) {
    return { error: "No prepaid seats remaining." };
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const cnic = String(formData.get("cnic") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const slotKey = String(formData.get("slot") ?? ""); // "<parentUserId>:<wing>"

  if (!fullName || !cnic || !phone) {
    return { error: "Please fill in every required field." };
  }
  if (!CNIC_RE.test(cnic)) {
    return { error: "CNIC must look like 12345-1234567-1." };
  }
  if (!PHONE_RE.test(phone)) {
    return { error: "Phone must be 11 digits, e.g. 03001234567." };
  }
  const [parentUserId, wingRaw] = slotKey.split(":");
  const wing = wingRaw as WingSide;
  if (!parentUserId || (wing !== "left" && wing !== "right")) {
    return { error: "Choose where to place this person." };
  }

  await connectToDatabase();

  if (await Profile.exists({ cnic })) {
    return { error: "An account with this CNIC already exists." };
  }
  if (await Profile.exists({ phone })) {
    return { error: "An account with this phone number already exists." };
  }

  // The chosen parent must be the SM themselves or someone THIS SM placed
  // earlier - never an arbitrary node elsewhere in the tree.
  const parentIsSelf = parentUserId === smId;
  const parentProfile = parentIsSelf
    ? null
    : await Profile.findOne(
        { _id: parentUserId, added_by_sm_id: smId },
        "_id"
      ).lean();
  if (!parentIsSelf && !parentProfile) {
    return { error: "That placement is no longer available." };
  }

  const session = await mongoose.startSession();
  let newCode = "";

  try {
    await session.withTransaction(async () => {
      // Re-read and spend the seat atomically inside the transaction -
      // returns the document from BEFORE the decrement, so
      // sm_next_seat_number here is the exact seat number being spent
      // right now.
      const spent = await Profile.findOneAndUpdate(
        { _id: smId, sm_seats_remaining: { $gt: 0 } },
        { $inc: { sm_seats_remaining: -1, sm_next_seat_number: 1 } },
        { session, new: false }
      );
      if (!spent) throw new Error("No prepaid seats remaining.");
      const seatNumber = spent.sm_next_seat_number as number;
      const smCode = spent.referral_code as string;

      const parentNode = await BinaryTreeNode.findOne(
        { user_id: parentUserId },
        null,
        { session }
      );
      if (!parentNode) throw new Error("That placement is no longer available.");

      const existingChild = await BinaryTreeNode.findOne(
        { parent_id: parentUserId, wing },
        null,
        { session }
      );
      if (existingChild) throw new Error("That wing was just filled - pick another.");

      const parentId = new mongoose.Types.ObjectId(parentUserId);
      const depthLevel = (parentNode.depth_level as number) + 1;

      const newId = new mongoose.Types.ObjectId();
      const code = makeSmSeatCode(smCode, seatNumber);
      const passwordHash = await bcrypt.hash(code, 10);

      const [newProfile] = await Profile.create(
        [
          {
            _id: newId,
            full_name: fullName,
            cnic,
            phone,
            password_hash: passwordHash,
            referral_code: code,
            status: "active", // prepaid - no deposit/approval step of their own
            profile_completed: false,
            added_by_sm_id: smId,
            sm_seat_number: seatNumber,
          },
        ],
        { session, ordered: true }
      );

      await BinaryTreeNode.create(
        [{ user_id: newProfile._id, parent_id: parentId, wing, depth_level: depthLevel }],
        { session, ordered: true }
      );

      // Same welcome-bonus wallet credit and pair of forward referral
      // links every newly-activated member gets (see approveDepositAction)
      // - this member is active immediately, so both happen now instead
      // of waiting on a deposit approval that will never come.
      await Wallet.updateOne(
        { user_id: newProfile._id },
        { $inc: { main_balance: 1000, total_earned: 1000 }, $setOnInsert: { withdrawable_balance: 0 } },
        { upsert: true, session }
      );

      const linkExpiresAt = new Date(Date.now() + REFERRAL_LINK_LIFETIME_MS);
      await ReferralLink.create(
        [
          { owner_id: newProfile._id, wing: "left", expires_at: linkExpiresAt },
          { owner_id: newProfile._id, wing: "right", expires_at: linkExpiresAt },
        ],
        { session, ordered: true }
      );

      await processPairCommissions(newProfile._id, parentId, wing, session);

      newCode = code;
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not add this member." };
  } finally {
    await session.endSession();
  }

  revalidatePath("/dashboard");
  return { success: `${fullName} added.`, code: newCode };
}

export interface RpcActionState {
  error?: string;
  success?: string;
}

// Lets an active GM (not already SM, not a staff account) ask the admin to
// convert their account to Sale Manager - see approveSmPromotionAction /
// rejectSmPromotionAction in src/actions/admin.ts for what an admin does
// with this request. Per the client's explicit rule, GM is the only
// account type that can be promoted to SM, and a single person can never
// hold both roles at once (see Profile.ts).
export async function requestSmPromotionAction(): Promise<RpcActionState> {
  const { userId, profile } = await getSessionProfile();
  if (!userId || !profile) {
    return { error: "Not authorized." };
  }
  if (profile.role !== "user" || !profile.is_gm) {
    return { error: "Only a GM can request promotion to Sale Manager." };
  }
  if (profile.is_sm) {
    return { error: "You're already a Sale Manager." };
  }
  if (profile.status !== "active") {
    return { error: "Your account isn't active yet." };
  }
  if (profile.sm_promotion_requested) {
    return { error: "You already have a pending request with the admin." };
  }

  await connectToDatabase();
  await Profile.updateOne(
    { _id: userId },
    { $set: { sm_promotion_requested: true, sm_promotion_requested_at: new Date() } }
  );

  revalidatePath("/dashboard");
  return { success: "Request sent - the admin will review it." };
}
