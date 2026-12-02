import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { BinaryTreeNode } from "@/models/BinaryTreeNode";
import { ReferralLink } from "@/models/ReferralLink";
import { processPairCommissions } from "@/lib/commission";
import { makeReferralCode } from "@/lib/referralLinks";
import type { WingSide } from "@/types/database.types";

export class RegistrationError extends Error {}

function isLinkUsable(link: {
  uses_count: number;
  is_expired: boolean;
  expires_at?: Date | null;
}): boolean {
  if (link.is_expired || link.uses_count >= 1) return false;
  if (link.expires_at && new Date() > link.expires_at) return false;
  return true;
}

// Advisory-only check, mirrors check_referral_link() from
// supabase/migrations/0002_referral_system.sql, tightened per the current
// rules: registration is invite-only now (no more "first visitor becomes
// the tree root" bootstrap case - that's handled directly by admin, via
// createPersonAction, for every GM or Sale Manager's own tree root), each
// wing is good for exactly one signup,
// and a link goes stale 5 hours after it's created even if never used
// (fraud control) - the owner can regenerate a timed-out-unused link from
// their dashboard, see regenerateReferralLinkAction.
// Lets /register show a clean message before the form loads -
// registerUserInDb() below is the real, race-safe enforcement and can go
// briefly stale between page load and submit, same caveat as the original.
export async function checkReferralLink(
  ownerId: string | null,
  wing: WingSide | null
): Promise<string | null> {
  await connectToDatabase();

  if (!ownerId) {
    return "A referral link is required to register.";
  }
  if (!wing) return "Invalid referral link.";

  const link = await ReferralLink.findOne({ owner_id: ownerId, wing });
  if (!link) return "This referral link does not exist.";
  if (link.is_expired || link.uses_count >= 1) {
    return "This referral link has already been used and is no longer active.";
  }
  if (link.expires_at && new Date() > link.expires_at) {
    return "This referral link has expired.";
  }

  const ownerNode = await BinaryTreeNode.findOne({ user_id: ownerId });
  if (!ownerNode) return "This referral link is not active yet.";

  return null;
}

interface RegisterInput {
  fullName: string;
  cnic: string;
  phone: string;
  ref: string | null;
  wing: WingSide | null;
}

// Mirrors handle_new_user() (0002's version) + process_pair_commissions()
// (0003), both of which fire inside one implicit Postgres transaction.
// Validates the referral link race-safely, creates the profile, places it
// in binary_tree, consumes the referral link's single use, and runs the
// commission cascade - all inside one Mongo transaction, same guarantee.
//
// A referral link is now mandatory for every signup through this path - the
// one exception (a GM or Sale Manager's own tree root) is created directly
// by an admin via createPersonAction, never through this public flow.
export async function registerUserInDb(
  input: RegisterInput
): Promise<{ userId: string; code: string }> {
  await connectToDatabase();

  // Advisory pre-checks for a clean error message - there is no unique
  // index backing the phone check (only cnic/email/referral_code are
  // unique+sparse at the schema level), so this is a race-safety gap
  // shared with the admin-side GM/staff creation flows, not new here.
  if (await Profile.exists({ cnic: input.cnic })) {
    throw new RegistrationError("An account with this CNIC already exists.");
  }
  if (await Profile.exists({ phone: input.phone })) {
    throw new RegistrationError("An account with this phone number already exists.");
  }

  if (!input.ref || !input.wing) {
    throw new RegistrationError("A referral link is required to register.");
  }
  // Narrowed once, here - a plain local const's narrowing survives into
  // the nested withTransaction() closure below; input.ref/input.wing's
  // own narrowing would not (TS only tracks object-property narrowing
  // within the same function scope).
  const ref = input.ref;
  const wing = input.wing;

  const session = await mongoose.startSession();
  let newUserId = "";
  let newCode = "";

  try {
    await session.withTransaction(async () => {
      const link = await ReferralLink.findOne(
        { owner_id: ref, wing },
        null,
        { session }
      );
      if (!link) {
        throw new RegistrationError("This referral link does not exist.");
      }
      if (!isLinkUsable(link)) {
        throw new RegistrationError(
          link.is_expired || link.uses_count >= 1
            ? "This referral link has already been used and is no longer active."
            : "This referral link has expired."
        );
      }

      const parentNode = await BinaryTreeNode.findOne(
        { user_id: ref },
        null,
        { session }
      );
      if (!parentNode) {
        throw new RegistrationError("This referral link is not active yet.");
      }

      const parentId = new mongoose.Types.ObjectId(ref);
      const depthLevel = parentNode.depth_level + 1;

      // The member's referral code/login credential is generated right
      // here, the moment the account is created - not deferred to deposit
      // approval like approveDepositAction's backfill - so it is tied to
      // this profile from before payment even happens. The _id is
      // pre-generated so makeReferralCode() (which derives the code from
      // the id) can run before the insert.
      const newId = new mongoose.Types.ObjectId();
      const code = makeReferralCode(newId.toString());
      const passwordHash = await bcrypt.hash(code, 10);

      const [profile] = await Profile.create(
        [
          {
            _id: newId,
            full_name: input.fullName,
            cnic: input.cnic,
            phone: input.phone,
            password_hash: passwordHash,
            referral_code: code,
            // Everything else (gender, email, city, WhatsApp, address,
            // profile picture) is collected later, on the "complete your
            // profile" step the member sees right after their deposit is
            // approved - see completeProfileAction in src/actions/auth.ts
            // and requireProfileCompletion() in src/lib/auth.ts.
            profile_completed: false,
          },
        ],
        { session, ordered: true }
      );

      await BinaryTreeNode.create(
        [
          {
            user_id: profile._id,
            parent_id: parentId,
            wing,
            depth_level: depthLevel,
          },
        ],
        { session, ordered: true }
      );

      await ReferralLink.updateOne(
        { _id: link._id },
        { $set: { uses_count: link.uses_count + 1, is_expired: true } },
        { session }
      );

      newUserId = profile._id.toString();
      newCode = code;

      await processPairCommissions(profile._id, parentId, wing, session);
    });
  } finally {
    await session.endSession();
  }

  return { userId: newUserId, code: newCode };
}
