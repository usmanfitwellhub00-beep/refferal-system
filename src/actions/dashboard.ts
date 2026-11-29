"use server";

import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/mongodb";
import { ReferralLink } from "@/models/ReferralLink";
import { getSessionProfile } from "@/lib/auth";
import { REFERRAL_LINK_LIFETIME_MS, isUsedLinkOrphaned } from "@/lib/referralLinks";
import type { WingSide } from "@/types/database.types";

export interface RpcActionState {
  error?: string;
}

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
