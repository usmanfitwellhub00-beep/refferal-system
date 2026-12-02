// Plain data-transfer-object types for the MongoDB-backed app. These mirror
// the original Postgres row shapes 1:1 (see supabase/migrations/*.sql for
// the historical source of truth on exact semantics) so every UI
// component/action written against the Supabase version keeps working
// unchanged - only the id format changed: a MongoDB ObjectId hex string (24
// chars) instead of a Postgres UUID. src/lib/mappers.ts converts lean
// Mongoose documents into these shapes.

export type UserRole = "user" | "accountant" | "admin" | "hr" | "owner";
export type UserStatus = "pending_payment" | "active" | "rejected";
export type DepositStatus = "pending" | "approved" | "rejected";
export type PaymentMethod = "easypaisa" | "jazzcash";
export type WingSide = "left" | "right";
export type Gender = "male" | "female";

export type Profile = {
  id: string;
  full_name: string;
  // Only set for members who went through the paid public registration flow
  // (see registerUserInDb) - admin-created staff/root accounts don't have
  // these.
  cnic: string | null;
  phone: string | null;
  whatsapp_number: string | null;
  // Optional now - a profile can have no email on file. Anything that
  // reads this must handle null (login by email just won't match; the
  // FORCE_OWNER_EMAILS check in lib/auth.ts already guards for it).
  email: string | null;
  gender: Gender | null;
  guardian_name: string | null;
  profile_pic_url: string | null;
  city: string | null;
  address: string | null;
  payment_method: PaymentMethod | null;
  account_title: string | null;
  account_number: string | null;
  role: UserRole;
  is_gm: boolean;
  // Sale Manager fields - see Profile.ts for the full explanation.
  is_sm: boolean;
  sm_seats_remaining: number;
  sm_next_seat_number: number;
  added_by_sm_id: string | null;
  sm_seat_number: number | null;
  sm_seats_granted_total: number;
  sm_promotion_requested: boolean;
  sm_promotion_requested_at: string | null;
  sm_promotion_max_amount: number | null;
  status: UserStatus;
  referral_code: string | null;
  profile_completed: boolean;
  created_at: string;
};

export type Deposit = {
  id: string;
  user_id: string;
  amount: number;
  receipt_proof_url: string;
  trx_id: string | null;
  status: DepositStatus;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
};

export type Wallet = {
  user_id: string;
  main_balance: number;
  withdrawable_balance: number;
  total_earned: number;
  updated_at: string;
};

export type ReferralLink = {
  id: string;
  owner_id: string;
  wing: WingSide;
  uses_count: number;
  is_expired: boolean;
  created_at: string;
};

export type BinaryTreeNode = {
  id: string;
  user_id: string;
  parent_id: string | null;
  wing: WingSide | null;
  depth_level: number;
  created_at: string;
};

export type CommissionLog = {
  id: string;
  beneficiary_id: string;
  source_user_id: string | null;
  source_pair_level: number;
  amount: number;
  created_at: string;
};
