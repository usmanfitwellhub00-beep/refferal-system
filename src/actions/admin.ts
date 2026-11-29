"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { BinaryTreeNode } from "@/models/BinaryTreeNode";
import { Wallet } from "@/models/Wallet";
import { ReferralLink } from "@/models/ReferralLink";
import { getSessionProfile } from "@/lib/auth";
import { makeReferralCode, REFERRAL_LINK_LIFETIME_MS } from "@/lib/referralLinks";
import { uploadProfilePic, deleteCloudinaryAsset } from "@/lib/cloudinary";
import { Deposit } from "@/models/Deposit";
import { CommissionLog } from "@/models/CommissionLog";
import type { ActionState } from "@/actions/auth";
import type { Gender, UserRole } from "@/types/database.types";

export interface RpcActionState {
  error?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^0\d{10}$/;
const MAX_PROFILE_PIC_BYTES = 5 * 1024 * 1024; // 5MB
const CNIC_RE = /^\d{5}-\d{7}-\d{1}$/;
const STAFF_ROLE_LABELS: Record<string, string> = {
  accountant: "accountant",
  hr: "HR",
  admin: "admin",
};

// Mirrors promote_to_accountant() from
// supabase/migrations/0004_staff_management.sql / 0005_owner_role.sql
// (owner gains the same power as admin here). Only one accountant at a
// time: promoting someone new automatically demotes whoever currently
// holds it.
export async function promoteToAccountantAction(userId: string): Promise<RpcActionState> {
  const { profile: me } = await getSessionProfile();
  if (!me || (me.role !== "admin" && me.role !== "owner")) {
    return { error: "Only an admin or the owner can promote a user to accountant." };
  }

  await connectToDatabase();
  const target = await Profile.findById(userId);
  if (!target) return { error: "User not found." };
  if (target.role !== "user" && target.role !== "accountant") {
    return { error: "Only a regular member can be promoted to accountant." };
  }

  // Only one accountant at a time, enforced here (not just hidden in the
  // UI) - demoting the current one and promoting someone new used to
  // happen in the same click, which was confusing (the outgoing
  // accountant's removal wasn't its own visible, confirmed step). Now
  // the admin has to demote the current accountant first, then promote
  // the new one as a separate, deliberate action.
  const existingAccountant = await Profile.findOne({ role: "accountant", _id: { $ne: userId } });
  if (existingAccountant) {
    return {
      error: `${existingAccountant.full_name} is already the accountant. Demote them first, then promote this member.`,
    };
  }

  await Profile.updateOne({ _id: userId }, { $set: { role: "accountant" } });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return {};
}

export async function demoteAccountantAction(userId: string): Promise<RpcActionState> {
  const { profile: me } = await getSessionProfile();
  if (!me || (me.role !== "admin" && me.role !== "owner")) {
    return { error: "Only an admin or the owner can demote an accountant." };
  }

  await connectToDatabase();
  await Profile.updateOne(
    { _id: userId, role: "accountant" },
    { $set: { role: "user" } }
  );

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return {};
}

// Owner-only: manage the admin tier itself. Admin is under the owner, so
// only the owner can create or remove admins.
export async function promoteToAdminAction(userId: string): Promise<RpcActionState> {
  const { profile: me } = await getSessionProfile();
  if (!me || me.role !== "owner") {
    return { error: "Only the owner can promote a user to admin." };
  }

  await connectToDatabase();
  const target = await Profile.findById(userId);
  if (!target) return { error: "User not found." };
  if (target.role !== "user") {
    return { error: "Only a regular member can be promoted to admin." };
  }

  await Profile.updateOne({ _id: userId }, { $set: { role: "admin" } });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return {};
}

export async function demoteAdminAction(userId: string): Promise<RpcActionState> {
  const { profile: me } = await getSessionProfile();
  if (!me || me.role !== "owner") {
    return { error: "Only the owner can demote an admin." };
  }

  await connectToDatabase();
  await Profile.updateOne({ _id: userId, role: "admin" }, { $set: { role: "user" } });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return {};
}


// Admin-created staff accounts: this is now the ONLY way accountant/HR/admin
// accounts get created - there is no public signup path for staff any more.
// Role is just whatever the admin picks from the dropdown below; it's never
// inferred from the person's name, email, or anything else about them.
export async function createStaffAccountAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { profile: me } = await getSessionProfile();
  if (!me || (me.role !== "admin" && me.role !== "owner")) {
    return { error: "Only an admin or the owner can add employee accounts." };
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const whatsappNumber = String(formData.get("whatsapp_number") ?? "").trim();
  const genderRaw = String(formData.get("gender") ?? "").trim();
  const gender = (genderRaw || null) as Gender | null;
  const guardianName = String(formData.get("guardian_name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const profilePicFile = formData.get("profile_pic") as File | null;
  const cnic = String(formData.get("cnic") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "") as UserRole;
  // An employee can also be a GM - a staff role and GM status are
  // independent of each other, and more than one GM can exist at once.
  const makeGm = formData.get("make_gm") === "on";

  if (!fullName || !email || !password) {
    return { error: "Fill in every field." };
  }
  if (!EMAIL_RE.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (phone && !PHONE_RE.test(phone)) {
    return { error: "Phone must be 11 digits, e.g. 03001234567." };
  }
  if (whatsappNumber && !PHONE_RE.test(whatsappNumber)) {
    return { error: "WhatsApp number must be 11 digits, e.g. 03001234567." };
  }
  if (gender && gender !== "male" && gender !== "female") {
    return { error: "Select a valid gender, or leave it blank." };
  }
  if (cnic && !CNIC_RE.test(cnic)) {
    return { error: "CNIC must be in the format 12345-1234567-1, or left blank." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  // A plain admin can create accountants/HR, but only the owner can create
  // another admin - mirrors promoteToAdminAction's owner-only rule above.
  const assignableRoles: UserRole[] =
    me.role === "owner" ? ["accountant", "hr", "admin"] : ["accountant", "hr"];
  if (!assignableRoles.includes(role)) {
    return { error: "Choose a valid role." };
  }

  await connectToDatabase();
  if (await Profile.exists({ email })) {
    return { error: "An account with this email already exists." };
  }
  if (phone && (await Profile.exists({ phone }))) {
    return { error: "An account with this phone number already exists." };
  }
  if (cnic && (await Profile.exists({ cnic }))) {
    return { error: "An account with this CNIC already exists." };
  }

  let profilePicUrl: string | null = null;
  if (profilePicFile && profilePicFile.size > 0) {
    if (profilePicFile.size > MAX_PROFILE_PIC_BYTES) {
      return { error: "Profile picture must be under 5MB." };
    }
    try {
      const buffer = Buffer.from(await profilePicFile.arrayBuffer());
      profilePicUrl = await uploadProfilePic(buffer, `${Date.now()}-${Math.random()}`);
    } catch (err) {
      return {
        error: `Profile picture upload failed: ${err instanceof Error ? err.message : "unknown error"}`,
      };
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);

  // Every field below Account details is optional for a staff account
  // (it skips the public, paid registration flow entirely - see
  // Profile.ts), so each one is only included when actually filled in.
  const optionalFields = {
    ...(whatsappNumber ? { whatsapp_number: whatsappNumber } : {}),
    ...(gender ? { gender } : {}),
    ...(guardianName ? { guardian_name: guardianName } : {}),
    ...(city ? { city } : {}),
    ...(address ? { address } : {}),
    ...(cnic ? { cnic } : {}),
    ...(profilePicUrl ? { profile_pic_url: profilePicUrl } : {}),
  };

  if (!makeGm) {
    await Profile.create({
      full_name: fullName,
      email,
      phone: phone || null,
      password_hash: passwordHash,
      role,
      status: "active",
      ...optionalFields,
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin");
    return { success: `${fullName} was added as ${STAFF_ROLE_LABELS[role] ?? role}.` };
  }

  // Also make them a GM: on top of their staff role and normal email +
  // password login, give them their own chain to run - a tree root,
  // wallet, referral code and links, same as the dedicated "Add GM" flow.
  const gmSession = await mongoose.startSession();
  try {
    await gmSession.withTransaction(async () => {
      const [profile] = await Profile.create(
        [
          {
            full_name: fullName,
            email,
            phone: phone || null,
            password_hash: passwordHash,
            role,
            status: "active",
            is_gm: true,
            ...optionalFields,
          },
        ],
        { session: gmSession, ordered: true }
      );

      profile.referral_code = makeReferralCode(profile._id.toString());
      await profile.save({ session: gmSession });

      await BinaryTreeNode.create(
        [{ user_id: profile._id, parent_id: null, wing: null, depth_level: 0 }],
        { session: gmSession, ordered: true }
      );

      await Wallet.create(
        [{ user_id: profile._id, main_balance: 1000, withdrawable_balance: 0, total_earned: 1000 }],
        { session: gmSession, ordered: true }
      );

      const linkExpiresAt = new Date(Date.now() + REFERRAL_LINK_LIFETIME_MS);
      await ReferralLink.create(
        [
          { owner_id: profile._id, wing: "left", uses_count: 0, is_expired: false, expires_at: linkExpiresAt },
          { owner_id: profile._id, wing: "right", uses_count: 0, is_expired: false, expires_at: linkExpiresAt },
        ],
        { session: gmSession, ordered: true }
      );
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not add the employee." };
  } finally {
    await gmSession.endSession();
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return {
    success: `${fullName} was added as ${STAFF_ROLE_LABELS[role] ?? role} and GM. They sign in with their email and password as usual.`,
  };
}


// Replaces createStaffAccountAction + createRootMemberAction as the single
// entry point behind "Add person": every person gets the same full set of
// fields, and the Role management section decides what they become -
// an employee role (accountant/HR/admin), a GM (its own chain - tree
// root, wallet, referral code and links), or both at once. At least one
// of the two is required. A GM's code-login never checks password_hash
// (see src/auth.ts), so it works unconditionally alongside an employee's
// email + password login - the two credentials don't need to match.
export async function createPersonAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { profile: me } = await getSessionProfile();
  if (!me || (me.role !== "admin" && me.role !== "owner")) {
    return { error: "Only an admin or the owner can add a person." };
  }

  await connectToDatabase();

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const whatsappNumber = String(formData.get("whatsapp_number") ?? "").trim();
  const gender = String(formData.get("gender") ?? "") as Gender;
  const guardianName = String(formData.get("guardian_name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const profilePicFile = formData.get("profile_pic") as File | null;
  const cnic = String(formData.get("cnic") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const employeeRoleRaw = String(formData.get("employee_role") ?? "").trim();
  const isEmployee = employeeRoleRaw !== "";
  const employeeRole = employeeRoleRaw as UserRole;
  const makeGm = formData.get("make_gm") === "on";

  if (!isEmployee && !makeGm) {
    return { error: "Pick an employee role, check \"Make this person a GM\", or both." };
  }
  if (!fullName || !phone || !whatsappNumber || !gender || !city) {
    return { error: "Fill in every required field." };
  }
  if (!PHONE_RE.test(phone)) {
    return { error: "Phone must be 11 digits, e.g. 03001234567." };
  }
  if (!PHONE_RE.test(whatsappNumber)) {
    return { error: "WhatsApp number must be 11 digits, e.g. 03001234567." };
  }
  if (gender !== "male" && gender !== "female") {
    return { error: "Select a gender." };
  }
  if (cnic && !CNIC_RE.test(cnic)) {
    return { error: "CNIC must be in the format 12345-1234567-1, or left blank." };
  }
  if (email && !EMAIL_RE.test(email)) {
    return { error: "Enter a valid email address, or leave it blank." };
  }

  // An employee role needs email + password (Employee login); a GM-only
  // person has neither - they sign in with their auto-generated code
  // instead (see src/auth.ts).
  const assignableRoles: UserRole[] =
    me.role === "owner" ? ["accountant", "hr", "admin"] : ["accountant", "hr"];
  if (isEmployee) {
    if (!assignableRoles.includes(employeeRole)) {
      return { error: "Choose a valid employee role." };
    }
    if (!email) {
      return { error: "Add an email - it's needed to sign in as an employee." };
    }
    if (!password || password.length < 8) {
      return { error: "Password must be at least 8 characters." };
    }
  }

  if (email && (await Profile.exists({ email }))) {
    return { error: "An account with this email already exists." };
  }
  if (await Profile.exists({ phone })) {
    return { error: "An account with this phone number already exists." };
  }
  if (cnic && (await Profile.exists({ cnic }))) {
    return { error: "An account with this CNIC already exists." };
  }

  let profilePicUrl: string | null = null;
  if (profilePicFile && profilePicFile.size > 0) {
    if (profilePicFile.size > MAX_PROFILE_PIC_BYTES) {
      return { error: "Profile picture must be under 5MB." };
    }
    try {
      const buffer = Buffer.from(await profilePicFile.arrayBuffer());
      profilePicUrl = await uploadProfilePic(buffer, `${Date.now()}-${Math.random()}`);
    } catch (err) {
      return {
        error: `Profile picture upload failed: ${err instanceof Error ? err.message : "unknown error"}`,
      };
    }
  }

  const role: UserRole = isEmployee ? employeeRole : "user";
  const passwordHash = isEmployee
    ? await bcrypt.hash(password, 10)
    // GM-only accounts have no employee login, so this is never checked
    // against (see the CODE_RE branch in src/auth.ts) - just a
    // placeholder so the required schema field is satisfied.
    : await bcrypt.hash(`${Date.now()}-${Math.random()}`, 10);

  const baseFields = {
    full_name: fullName,
    ...(email ? { email } : {}),
    phone,
    whatsapp_number: whatsappNumber,
    gender,
    ...(guardianName ? { guardian_name: guardianName } : {}),
    ...(profilePicUrl ? { profile_pic_url: profilePicUrl } : {}),
    city,
    ...(address ? { address } : {}),
    ...(cnic ? { cnic } : {}),
    password_hash: passwordHash,
    role,
    status: "active" as const,
    is_gm: makeGm,
  };

  const roleLabel = isEmployee ? STAFF_ROLE_LABELS[role] ?? role : "";

  if (!makeGm) {
    await Profile.create(baseFields);
    revalidatePath("/admin/users");
    revalidatePath("/admin");
    return { success: `${fullName} was added as ${roleLabel}.` };
  }

  const session = await mongoose.startSession();
  let generatedCode = "";

  try {
    await session.withTransaction(async () => {
      const [profile] = await Profile.create([baseFields], { session, ordered: true });

      generatedCode = makeReferralCode(profile._id.toString());
      profile.referral_code = generatedCode;
      await profile.save({ session });

      await BinaryTreeNode.create(
        [{ user_id: profile._id, parent_id: null, wing: null, depth_level: 0 }],
        { session, ordered: true }
      );

      await Wallet.create(
        [{ user_id: profile._id, main_balance: 1000, withdrawable_balance: 0, total_earned: 1000 }],
        { session, ordered: true }
      );

      const linkExpiresAt = new Date(Date.now() + REFERRAL_LINK_LIFETIME_MS);
      await ReferralLink.create(
        [
          { owner_id: profile._id, wing: "left", uses_count: 0, is_expired: false, expires_at: linkExpiresAt },
          { owner_id: profile._id, wing: "right", uses_count: 0, is_expired: false, expires_at: linkExpiresAt },
        ],
        { session, ordered: true }
      );
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not add this person." };
  } finally {
    await session.endSession();
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return {
    success: isEmployee
      ? `${fullName} was added as ${roleLabel} and GM - they sign in with their email + password as an employee, or with the code below as a GM.`
      : `${fullName} was added as a GM - share their login code below so they can sign in.`,
    code: generatedCode,
  };
}

// The exception to "registration always requires a referral link": a GM,
// who starts a brand-new chain with no referrer of their own. More than
// one GM can exist at once - each "Add GM" call seeds an independent tree,
// so several chains can grow side by side.
//
// Superseded by createPersonAction above (kept only so nothing else that
// might still reference it breaks); the "Add GM" / "Add employee" UI now
// calls createPersonAction via the single "Add person" dialog.
export async function createRootMemberAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { profile: me } = await getSessionProfile();
  if (!me || (me.role !== "admin" && me.role !== "owner")) {
    return { error: "Only an admin or the owner can add a GM." };
  }

  await connectToDatabase();

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const whatsappNumber = String(formData.get("whatsapp_number") ?? "").trim();
  const gender = String(formData.get("gender") ?? "") as Gender;
  const guardianName = String(formData.get("guardian_name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const profilePicFile = formData.get("profile_pic") as File | null;
  const cnic = String(formData.get("cnic") ?? "").trim();
  // Optional - if the admin sets one, it replaces the auto-generated,
  // code-derived password below so this GM can also (or instead) sign in
  // via Employee login (email + password). Leave blank to keep the
  // existing behavior: the login code doubles as the password.
  const password = String(formData.get("password") ?? "");

  if (!fullName || !phone || !whatsappNumber || !gender || !city) {
    return { error: "Fill in every required field." };
  }
  if (email && !EMAIL_RE.test(email)) {
    return { error: "Enter a valid email address, or leave it blank." };
  }
  if (password && password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (password && !email) {
    return { error: "Add an email too - it's needed to sign in with the password." };
  }
  if (!PHONE_RE.test(phone)) {
    return { error: "Phone must be 11 digits, e.g. 03001234567." };
  }
  if (!PHONE_RE.test(whatsappNumber)) {
    return { error: "WhatsApp number must be 11 digits, e.g. 03001234567." };
  }
  if (gender !== "male" && gender !== "female") {
    return { error: "Select a gender." };
  }
  if (cnic && !CNIC_RE.test(cnic)) {
    return { error: "CNIC must be in the format 12345-1234567-1, or left blank." };
  }
  if (email && (await Profile.exists({ email }))) {
    return { error: "An account with this email already exists." };
  }
  if (cnic && (await Profile.exists({ cnic }))) {
    return { error: "An account with this CNIC already exists." };
  }

  let profilePicUrl: string | null = null;
  if (profilePicFile && profilePicFile.size > 0) {
    if (profilePicFile.size > MAX_PROFILE_PIC_BYTES) {
      return { error: "Profile picture must be under 5MB." };
    }
    try {
      const buffer = Buffer.from(await profilePicFile.arrayBuffer());
      profilePicUrl = await uploadProfilePic(buffer, `${Date.now()}-${Math.random()}`);
    } catch (err) {
      return {
        error: `Profile picture upload failed: ${err instanceof Error ? err.message : "unknown error"}`,
      };
    }
  }

  const session = await mongoose.startSession();
  let generatedCode = "";

  try {
    await session.withTransaction(async () => {
      // Placeholder password_hash - the real, code-derived one below can
      // only be computed once the document exists and we know its _id.
      const tempHash = await bcrypt.hash(`${Date.now()}-${Math.random()}`, 10);

      const [profile] = await Profile.create(
        [
          {
            full_name: fullName,
            ...(email ? { email } : {}),
            phone,
            whatsapp_number: whatsappNumber,
            gender,
            ...(guardianName ? { guardian_name: guardianName } : {}),
            ...(profilePicUrl ? { profile_pic_url: profilePicUrl } : {}),
            city,
            ...(address ? { address } : {}),
            ...(cnic ? { cnic } : {}),
            password_hash: tempHash,
            role: "user",
            status: "active",
            is_gm: true,
          },
        ],
        { session, ordered: true }
      );

      generatedCode = makeReferralCode(profile._id.toString());
      profile.referral_code = generatedCode;
      // By default a GM signs in the same way every other member does -
      // with this code as their password on the one-field Member Login
      // screen. If the admin set a custom password above, that replaces
      // it instead, so this GM signs in with their email + that password
      // (Employee login) - the code is still generated and shown, but
      // stops being a valid password once a custom one is set.
      profile.password_hash = await bcrypt.hash(password || generatedCode, 10);
      await profile.save({ session });

      await BinaryTreeNode.create(
        [{ user_id: profile._id, parent_id: null, wing: null, depth_level: 0 }],
        { session, ordered: true }
      );

      await Wallet.create(
        [{ user_id: profile._id, main_balance: 1000, withdrawable_balance: 0, total_earned: 1000 }],
        { session, ordered: true }
      );

      const linkExpiresAt = new Date(Date.now() + REFERRAL_LINK_LIFETIME_MS);
      await ReferralLink.create(
        [
          { owner_id: profile._id, wing: "left", uses_count: 0, is_expired: false, expires_at: linkExpiresAt },
          { owner_id: profile._id, wing: "right", uses_count: 0, is_expired: false, expires_at: linkExpiresAt },
        ],
        { session, ordered: true }
      );
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not add the GM." };
  } finally {
    await session.endSession();
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return {
    success: password
      ? `${fullName} was added as a GM - they sign in with their email + the password you set (not the code below - that stops working as a password once a custom one is set).`
      : `${fullName} was added as a GM - share their login code below so they can sign in.`,
    code: generatedCode,
  };
}

// Lets an admin/owner fix up any existing account's identity, contact and
// location details after the fact - full name is the only thing that
// stays required, everything else here can be filled in, corrected, or
// cleared. Role, password, and GM/is_gm status are deliberately NOT
// editable from here - those go through the dedicated promote/demote
// actions above, which carry their own rules (only-one-accountant, etc.).
export async function updateProfileAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { profile: me } = await getSessionProfile();
  if (!me || (me.role !== "admin" && me.role !== "owner")) {
    return { error: "Only an admin or the owner can edit accounts." };
  }

  const userId = String(formData.get("user_id") ?? "").trim();
  if (!userId) {
    return { error: "Missing user id." };
  }

  await connectToDatabase();
  const target = await Profile.findById(userId);
  if (!target) {
    return { error: "User not found." };
  }
  if (target._id.toString() === me.id) {
    return { error: "Edit your own account from your profile page instead." };
  }
  if (target.role === "owner") {
    return { error: "The owner's account can't be edited from here." };
  }
  if (target.role === "admin" && me.role !== "owner") {
    return { error: "Only the owner can edit another admin's account." };
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const whatsappNumber = String(formData.get("whatsapp_number") ?? "").trim();
  const genderRaw = String(formData.get("gender") ?? "").trim();
  const gender = (genderRaw || null) as Gender | null;
  const guardianName = String(formData.get("guardian_name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const cnic = String(formData.get("cnic") ?? "").trim();
  const profilePicFile = formData.get("profile_pic") as File | null;

  if (!fullName) {
    return { error: "Full name is required." };
  }
  if (email && !EMAIL_RE.test(email)) {
    return { error: "Enter a valid email address, or leave it blank." };
  }
  if (phone && !PHONE_RE.test(phone)) {
    return { error: "Phone must be 11 digits, e.g. 03001234567." };
  }
  if (whatsappNumber && !PHONE_RE.test(whatsappNumber)) {
    return { error: "WhatsApp number must be 11 digits, e.g. 03001234567." };
  }
  if (gender && gender !== "male" && gender !== "female") {
    return { error: "Select a valid gender, or leave it blank." };
  }
  if (cnic && !CNIC_RE.test(cnic)) {
    return { error: "CNIC must be in the format 12345-1234567-1, or left blank." };
  }
  if (email && (await Profile.exists({ email, _id: { $ne: userId } }))) {
    return { error: "Another account already uses this email." };
  }
  if (phone && (await Profile.exists({ phone, _id: { $ne: userId } }))) {
    return { error: "Another account already uses this phone number." };
  }
  if (cnic && (await Profile.exists({ cnic, _id: { $ne: userId } }))) {
    return { error: "Another account already uses this CNIC." };
  }

  if (profilePicFile && profilePicFile.size > 0) {
    if (profilePicFile.size > MAX_PROFILE_PIC_BYTES) {
      return { error: "Profile picture must be under 5MB." };
    }
    try {
      const buffer = Buffer.from(await profilePicFile.arrayBuffer());
      target.profile_pic_url = await uploadProfilePic(buffer, `${Date.now()}-${Math.random()}`);
    } catch (err) {
      return {
        error: `Profile picture upload failed: ${err instanceof Error ? err.message : "unknown error"}`,
      };
    }
  }

  // Assigning undefined (rather than "" or null) is what makes Mongoose
  // $unset the field entirely on save - required so the sparse unique
  // indexes on email/cnic keep treating a cleared field as "not set"
  // instead of colliding with every other cleared row.
  target.full_name = fullName;
  target.email = email || undefined;
  target.phone = phone || undefined;
  target.whatsapp_number = whatsappNumber || undefined;
  target.gender = gender ?? undefined;
  target.guardian_name = guardianName || undefined;
  target.city = city || undefined;
  target.address = address || undefined;
  target.cnic = cnic || undefined;

  await target.save();

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return { success: `${fullName}'s details were updated.` };
}

// Admin/owner delete for a wrongly-added or no-longer-needed account.
// Fully clean delete: every row that is this person's OWN record goes -
// profile, tree placement, wallet, their referral links, every deposit
// they submitted, and every commission THEY earned (CommissionLog rows
// where they are the beneficiary) - plus the Cloudinary file behind each
// deleted deposit (receipt/screenshot) and their profile picture, removed
// from Cloudinary storage permanently. One thing is deliberately left
// alone: a CommissionLog row where this person is only the source (their
// past deposit/pairing earned commission FOR SOMEONE ELSE) is that other,
// still-active member's own earnings record, not this person's, so it
// stays - it just shows "Unknown member" as the source from then on
// (src/app/admin/commissions/page.tsx already handles that). Deliberately
// blocked whenever the target has people placed under them in the binary
// tree - removing an ancestor out from under a live downline would orphan
// that whole subtree, so the admin has to reassign/clear the downline
// first.
export async function deleteProfileAction(userId: string): Promise<RpcActionState> {
  const { profile: me } = await getSessionProfile();
  if (!me || (me.role !== "admin" && me.role !== "owner")) {
    return { error: "Only an admin or the owner can delete accounts." };
  }

  await connectToDatabase();
  const target = await Profile.findById(userId);
  if (!target) {
    return { error: "User not found." };
  }
  if (target._id.toString() === me.id) {
    return { error: "You can't delete your own account." };
  }
  if (target.role === "owner") {
    return { error: "The owner's account can't be deleted." };
  }
  if (target.role === "admin" && me.role !== "owner") {
    return { error: "Only the owner can delete another admin's account." };
  }

  const hasChildren = await BinaryTreeNode.exists({ parent_id: userId });
  if (hasChildren) {
    return {
      error:
        "This account has people placed under it in the tree, so it can't be deleted - reassign or clear their downline first.",
    };
  }

  // Gather every Cloudinary asset this person owns before their deposit
  // rows are deleted below - once gone, there is nothing left pointing at
  // these files, so they are read out first and purged from Cloudinary
  // after the transaction succeeds.
  const depositDocs = await Deposit.find({ user_id: userId }, "receipt_proof_url").lean();
  const mediaUrls = [
    target.profile_pic_url as string | undefined,
    ...depositDocs.map((d) => d.receipt_proof_url as string | undefined),
  ].filter((u): u is string => Boolean(u));

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Profile.deleteOne({ _id: userId }, { session });
      await BinaryTreeNode.deleteOne({ user_id: userId }, { session });
      await Wallet.deleteOne({ user_id: userId }, { session });
      await ReferralLink.deleteMany({ owner_id: userId }, { session });
      await Deposit.deleteMany({ user_id: userId }, { session });
      await CommissionLog.deleteMany({ beneficiary_id: userId }, { session });
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not delete the account." };
  } finally {
    await session.endSession();
  }

  // Best-effort and after the fact on purpose: the account is already
  // gone from the database at this point, so a Cloudinary hiccup never
  // blocks or reverses the deletion itself.
  await Promise.allSettled(mediaUrls.map((url) => deleteCloudinaryAsset(url)));

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return {};
}

// Admin-approved cleanup for a referral link that went stale (5 hours
// unused) without anyone registering through it - permanently removed only
// when an admin explicitly does this, never by a silent background job.
export async function deleteExpiredReferralLinkAction(linkId: string): Promise<RpcActionState> {
  const { profile: me } = await getSessionProfile();
  if (!me || (me.role !== "admin" && me.role !== "owner")) {
    return { error: "Only an admin or the owner can remove expired referral links." };
  }

  await connectToDatabase();
  const link = await ReferralLink.findById(linkId);
  if (!link) return { error: "Referral link not found." };

  const isStaleAndUnused =
    link.uses_count === 0 &&
    (link.is_expired || (link.expires_at && new Date() > link.expires_at));
  if (!isStaleAndUnused) {
    return { error: "This referral link isn't expired - it can't be removed." };
  }

  await ReferralLink.deleteOne({ _id: linkId });

  revalidatePath("/admin/referral-links");
  return {};
}

export interface RegeneratePasswordState {
  error?: string;
  password?: string;
}

// A random, readable password - excludes visually-confusable characters
// (0/O, 1/l/I) since an admin/accountant reads this off a screen and
// hands or messages it to someone. Not cryptographically hardened (same
// Math.random() standard already used for the placeholder passwords in
// createPersonAction/createGmAction above) - fine for this internal tool.
function generateRandomPassword(length = 10): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

// Admin/owner "update password": replaces this account's password with a
// fresh random one and hands the plaintext back ONCE so it can be shown
// and copied in UpdatePasswordButton - there is no way to recover or view
// an existing password (only password_hash is ever stored), so this is
// the only way to give someone a working password again. Mirrors the
// same self/owner/admin tiering as updateProfileAction above.
export async function regeneratePasswordAction(userId: string): Promise<RegeneratePasswordState> {
  const { profile: me } = await getSessionProfile();
  if (!me || (me.role !== "admin" && me.role !== "owner")) {
    return { error: "Only an admin or the owner can update a password." };
  }

  await connectToDatabase();
  const target = await Profile.findById(userId);
  if (!target) {
    return { error: "User not found." };
  }
  if (target._id.toString() === me.id) {
    return { error: "Update your own password from your profile page instead." };
  }
  if (target.role === "owner") {
    return { error: "The owner's password can't be changed from here." };
  }
  if (target.role === "admin" && me.role !== "owner") {
    return { error: "Only the owner can change another admin's password." };
  }

  const password = generateRandomPassword();
  target.password_hash = await bcrypt.hash(password, 10);
  await target.save();

  return { password };
}
