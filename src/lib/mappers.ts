// Converts lean Mongoose documents (plain objects from .lean()) into the
// plain DTO shapes in src/types/database.types.ts, so every existing
// component/action written against those types keeps working unchanged.
// Deliberately loosely typed (`any`-ish input) rather than wired through
// Mongoose's generic inference - this project currently has no working
// `tsc` check on the box doing this migration, so simple/predictable beats
// clever here.

import type {
  Profile,
  Deposit,
  Wallet,
  ReferralLink,
  BinaryTreeNode,
  CommissionLog,
} from "@/types/database.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LeanDoc = Record<string, any>;

function idStr(value: unknown): string {
  return (value as { toString(): string })?.toString?.() ?? String(value);
}

function isoStr(value: unknown): string {
  return new Date(value as string | number | Date).toISOString();
}

export function toProfileDTO(doc: LeanDoc): Profile {
  return {
    id: idStr(doc._id),
    full_name: doc.full_name,
    cnic: doc.cnic ?? null,
    phone: doc.phone ?? null,
    whatsapp_number: doc.whatsapp_number ?? null,
    is_gm: doc.is_gm ?? false,
    is_sm: doc.is_sm ?? false,
    sm_seats_remaining: doc.sm_seats_remaining ?? 0,
    sm_next_seat_number: doc.sm_next_seat_number ?? 1,
    added_by_sm_id: doc.added_by_sm_id ? doc.added_by_sm_id.toString() : null,
    sm_seat_number: doc.sm_seat_number ?? null,
    sm_seats_granted_total: doc.sm_seats_granted_total ?? 0,
    sm_promotion_requested: doc.sm_promotion_requested ?? false,
    sm_promotion_requested_at: doc.sm_promotion_requested_at
      ? isoStr(doc.sm_promotion_requested_at)
      : null,
    sm_promotion_max_amount: doc.sm_promotion_max_amount ?? null,
    email: doc.email ?? null,
    gender: doc.gender ?? null,
    guardian_name: doc.guardian_name ?? null,
    profile_pic_url: doc.profile_pic_url ?? null,
    city: doc.city ?? null,
    address: doc.address ?? null,
    payment_method: doc.payment_method ?? null,
    account_title: doc.account_title ?? null,
    account_number: doc.account_number ?? null,
    role: doc.role,
    status: doc.status,
    referral_code: doc.referral_code ?? null,
    profile_completed: doc.profile_completed ?? true,
    created_at: isoStr(doc.created_at),
  };
}

export function toDepositDTO(doc: LeanDoc): Deposit {
  return {
    id: idStr(doc._id),
    user_id: idStr(doc.user_id),
    amount: doc.amount,
    receipt_proof_url: doc.receipt_proof_url,
    trx_id: doc.trx_id ?? null,
    status: doc.status,
    verified_by: doc.verified_by ? idStr(doc.verified_by) : null,
    verified_at: doc.verified_at ? isoStr(doc.verified_at) : null,
    created_at: isoStr(doc.created_at),
  };
}

export function toWalletDTO(doc: LeanDoc): Wallet {
  return {
    user_id: idStr(doc.user_id),
    main_balance: doc.main_balance,
    withdrawable_balance: doc.withdrawable_balance,
    total_earned: doc.total_earned,
    updated_at: isoStr(doc.updated_at ?? Date.now()),
  };
}

export function toReferralLinkDTO(doc: LeanDoc): ReferralLink {
  return {
    id: idStr(doc._id),
    owner_id: idStr(doc.owner_id),
    wing: doc.wing,
    uses_count: doc.uses_count,
    is_expired: doc.is_expired,
    created_at: isoStr(doc.created_at),
  };
}

export function toBinaryTreeNodeDTO(doc: LeanDoc): BinaryTreeNode {
  return {
    id: idStr(doc._id),
    user_id: idStr(doc.user_id),
    parent_id: doc.parent_id ? idStr(doc.parent_id) : null,
    wing: doc.wing ?? null,
    depth_level: doc.depth_level,
    created_at: isoStr(doc.created_at),
  };
}

export function toCommissionLogDTO(doc: LeanDoc): CommissionLog {
  return {
    id: idStr(doc._id),
    beneficiary_id: idStr(doc.beneficiary_id),
    source_user_id: doc.source_user_id ? idStr(doc.source_user_id) : null,
    source_pair_level: doc.source_pair_level,
    amount: doc.amount,
    created_at: isoStr(doc.created_at),
  };
}
