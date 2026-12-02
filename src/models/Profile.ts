import { Schema, model, models } from "mongoose";

export const USER_ROLES = ["user", "accountant", "admin", "hr", "owner"] as const;
export const USER_STATUSES = ["pending_payment", "active", "rejected"] as const;
export const PAYMENT_METHODS = ["easypaisa", "jazzcash"] as const;
export const GENDERS = ["male", "female"] as const;

// Mirrors supabase/migrations/0001_init.sql's public.profiles table, plus a
// password_hash field - there's no separate auth.users table in Mongo, so
// the credential lives directly on the profile/user document.
// cnic/phone/payment_method/account_title/account_number are only filled in
// by the public, paid "user" registration flow (see registerUserInDb) - an
// admin-created staff account (accountant/hr/admin) or an admin-created GM
// skips the deposit flow entirely and never has these, so none of them are
// required at the schema level any more. cnic stays unique but sparse,
// since multiple staff rows can otherwise share "no cnic".
// is_gm is a separate flag, not a role - any account (a plain member OR an
// existing accountant/hr/admin) can also be a GM, and more than one GM can
// exist at once, each running their own independent chain/tree.
const profileSchema = new Schema(
  {
    full_name: { type: String, required: true },
    cnic: { type: String, unique: true, sparse: true },
    phone: { type: String },
    // Separate from `phone` - the registration form lets the member tick
    // "same as phone" instead of retyping it, but the two are always
    // stored as their own fields so staff can see/edit them independently
    // later (e.g. a member who changes their phone but keeps the same
    // WhatsApp number).
    whatsapp_number: { type: String },
    email: { type: String, unique: true, lowercase: true, trim: true, sparse: true },
    password_hash: { type: String, required: true },
    gender: { type: String, enum: GENDERS },
    // Label flips between "Father/Guardian Name" and "Father/Husband Name"
    // on the form depending on `gender` - stored as one neutral field
    // either way, always optional.
    guardian_name: { type: String },
    profile_pic_url: { type: String },
    city: { type: String },
    address: { type: String },
    payment_method: { type: String, enum: PAYMENT_METHODS },
    account_title: { type: String },
    account_number: { type: String },
    role: { type: String, enum: USER_ROLES, default: "user" },
    is_gm: { type: Boolean, default: false },
    // Sale Manager: a separate flag too, same idea as is_gm - any account
    // can also be an SM, granted whenever one of their own deposits is
    // approved for more than 1000 (see approveDepositAction). Paying
    // 10000 buys 10 "seats" (floor(amount/1000)) including the payer
    // themselves, so sm_seats_remaining starts at 9 - that many further
    // people can be placed directly into their own binary subtree with no
    // referral link or payment of their own (see
    // src/actions/salesManager.ts). A later top-up deposit (also >1000)
    // adds more seats on top via $inc rather than replacing the count.
    is_sm: { type: Boolean, default: false },
    sm_seats_remaining: { type: Number, default: 0 },
    // Monotonic counter for this SM's OWN seat numbering (1, 2, 3, ...) -
    // kept separate from sm_seats_remaining (which only ever counts down)
    // so each person they place gets a stable, ever-increasing seat label
    // for their compound login code (see makeSmSeatCode) regardless of
    // how many separate top-up deposits granted the seats.
    sm_next_seat_number: { type: Number, default: 1 },
    // Set only on a profile THIS SM placed directly (never on the SM's
    // own profile) - lets the system find "the rest of this SM's prepaid
    // subtree" later (see getOpenSmSlots) without it ever including
    // anyone that SM's downline brought in organically via a normal
    // referral link.
    added_by_sm_id: { type: Schema.Types.ObjectId, ref: "Profile", default: null },
    sm_seat_number: { type: Number, default: null },
    // Lifetime counter of every seat this profile has EVER been granted
    // (unlike sm_seats_remaining, which only counts down as they're
    // spent) - lets the system enforce the 16-level structural cap (see
    // src/lib/smCapacity.ts) across every top-up over this SM's whole
    // lifetime, not just the one deposit that first made them an SM.
    sm_seats_granted_total: { type: Number, default: 0 },
    // Self-service "I want to invest more and become a Sale Manager"
    // request from an existing active member/GM - sits here until an
    // admin approves or rejects it (see requestSmPromotionAction /
    // approveSmPromotionAction / rejectSmPromotionAction in
    // src/actions/salesManager.ts and src/actions/admin.ts).
    sm_promotion_requested: { type: Boolean, default: false },
    sm_promotion_requested_at: { type: Date, default: null },
    // Set the moment an admin approves a promotion request - the most
    // this person is allowed to pay on the gated payment screen that
    // follows, computed from their CURRENT depth_level via
    // maxLifetimeSmAmount() so the resulting placements can never push
    // past level 16 of their own GM's tree. Cleared back to null once
    // that deposit is approved/rejected and the promotion is resolved.
    sm_promotion_max_amount: { type: Number, default: null },
    status: { type: String, enum: USER_STATUSES, default: "pending_payment" },
    referral_code: { type: String, unique: true, sparse: true },
    // Gates the one-time "complete your profile" step after a member's
    // deposit is approved (see requireProfileCompletion() in
    // src/lib/auth.ts and completeProfileAction in src/actions/auth.ts).
    // Defaults true so every OTHER creation path - an existing account
    // from before this field existed, or an admin-created staff/GM
    // account (already given full details up front) - is treated as
    // already complete and never sees that step; only registerUserInDb
    // (the simplified public "name, CNIC, phone, password" signup form)
    // explicitly sets this false.
    profile_completed: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);

export const Profile = models.Profile || model("Profile", profileSchema, "profiles");
