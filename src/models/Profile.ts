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
