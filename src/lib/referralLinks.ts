import { BinaryTreeNode } from "@/models/BinaryTreeNode";

// Shared by accountant.ts (link creation on deposit approval) and admin.ts
// (link creation for an admin-added GM) - kept out of either
// "use server" actions file because a "use server" module may only export
// async functions; a plain helper/constant like these can't live there.
export function makeReferralCode(userId: string): string {
  return userId.slice(0, 8).toUpperCase();
}

// A Sale Manager's prepaid-seat members don't pay or use a referral link
// of their own, so they don't get the normal id-derived code above -
// instead their login code visibly ties back to which SM placed them and
// which seat they were: "<sm's own code>-<seat number>" (e.g.
// "65F3A21C-3"). CODE_RE in src/auth.ts accepts this compound shape too.
export function makeSmSeatCode(smCode: string, seatNumber: number): string {
  return `${smCode}-${seatNumber}`;
}

// Fraud control: an unused wing link goes stale 5 hours after creation,
// even though uses_count is still 0 - see isLinkUsable()/checkReferralLink()
// in src/lib/registration.ts. The owner can replace a timed-out-but-unused
// link with a fresh one from their dashboard - see
// regenerateReferralLinkAction in src/actions/dashboard.ts.
export const REFERRAL_LINK_LIFETIME_MS = 5 * 60 * 60 * 1000; // 5 hours

// True only for a link nobody has used yet whose 5 hour window has passed -
// the wing slot is still open, so this is the regenerate-eligible state.
// A link that was actually used (uses_count >= 1) is never "timed out":
// that wing slot is permanently filled regardless of this field.
export function isLinkTimedOut(link: {
  is_expired: boolean;
  uses_count: number;
  expires_at?: Date | string | null;
}): boolean {
  return (
    !link.is_expired &&
    link.uses_count === 0 &&
    Boolean(link.expires_at) &&
    new Date(link.expires_at as Date | string).getTime() < Date.now()
  );
}

// A link that WAS used (is_expired or uses_count >= 1) but whose child -
// the BinaryTreeNode placed under this owner, in this wing - has since
// been deleted (see deleteProfileAction's full clean-delete in
// src/actions/admin.ts). The wing slot is therefore genuinely empty
// again, even though this row's own fields still say "used" - distinct
// from isLinkTimedOut() above, which covers a link nobody ever used.
// Regenerating in this case isn't the fraud case the one-use-per-wing
// rule guards against: there is no live member whose slot would be
// displaced, because that member no longer exists at all.
export async function isUsedLinkOrphaned(
  ownerId: string,
  wing: "left" | "right",
  link: { is_expired: boolean; uses_count: number }
): Promise<boolean> {
  if (!link.is_expired && link.uses_count < 1) return false;
  const child = await BinaryTreeNode.findOne({ parent_id: ownerId, wing }).lean();
  return !child;
}
