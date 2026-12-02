"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { uploadProfilePic } from "@/lib/cloudinary";
import type { Gender } from "@/types/database.types";
import { parseRef, parseWing } from "@/lib/referral";
import { registerUserInDb, RegistrationError } from "@/lib/registration";

export interface ActionState {
  error?: string;
  success?: string;
  // Set only by createPersonAction when it creates a GM or Sale Manager -
  // their auto-generated login code, kept separate from the success
  // prose so the UI can show it in its own prominent, copyable box
  // instead of parsing it out of a sentence.
  code?: string;
}

const CNIC_RE = /^\d{5}-\d{7}-\d{1}$/;
const PHONE_RE = /^0\d{10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PROFILE_PIC_BYTES = 5 * 1024 * 1024; // 5MB

export async function registerUser(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const cnic = String(formData.get("cnic") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const ref = parseRef(String(formData.get("ref") ?? ""));
  const wing = parseWing(String(formData.get("wing") ?? ""));

  if (!fullName || !phone || !cnic) {
    return { error: "Please fill in every required field." };
  }
  if (!CNIC_RE.test(cnic)) {
    return { error: "CNIC must look like 12345-1234567-1." };
  }
  if (!PHONE_RE.test(phone)) {
    return { error: "Phone must be 11 digits, e.g. 03001234567." };
  }

  // No password is collected here any more - registerUserInDb generates
  // a referral code and hashes IT as the login credential the moment the
  // account is created (tied to the member from before payment, not
  // deferred to deposit approval). That same code signs them straight in
  // below.
  let code: string;
  try {
    ({ code } = await registerUserInDb({ fullName, cnic, phone, ref, wing }));
  } catch (err) {
    if (err instanceof RegistrationError) {
      return { error: err.message };
    }
    // Likely a race (same phone/cnic submitted twice at once).
    return { error: "Registration failed. Please try again." };
  }

  try {
    // The Credentials provider's authorize() reads `identifier`, not
    // `email` - phone is always collected at registration (gender, email,
    // city, WhatsApp, address and profile picture are filled in later, on
    // the "complete your profile" step after the deposit is approved -
    // see completeProfileAction below).
    await signIn("credentials", { identifier: phone, password: code, redirectTo: "/onboarding/payment" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: "Account created. Please sign in." };
    }
    throw error; // NEXT_REDIRECT - let Next.js handle the redirect
  }

  return {};
}

// Shown once, right after a member's deposit is approved and before their
// first look at /dashboard (see requireProfileCompletion() in
// src/lib/auth.ts) - collects everything the simplified public
// registration form above deliberately skipped: gender, guardian name,
// email, WhatsApp, city, address and profile picture. Payment details
// (method/account paid from) are collected separately, at deposit-upload
// time - see submitDeposit in src/actions/deposits.ts.
export async function completeProfileAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { userId, profile } = await getSessionProfile();

  if (!userId || !profile) {
    redirect("/login");
  }
  if (profile.role !== "user") {
    return { error: "Not applicable to this account." };
  }
  if (profile.profile_completed) {
    redirect("/dashboard");
  }

  const gender = String(formData.get("gender") ?? "") as Gender;
  const guardianName = String(formData.get("guardian_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const whatsappNumber = String(formData.get("whatsapp_number") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const profilePicFile = formData.get("profile_pic") as File | null;

  if (!city || !whatsappNumber) {
    return { error: "Please fill in every required field." };
  }
  if (gender !== "male" && gender !== "female") {
    return { error: "Select your gender." };
  }
  if (!PHONE_RE.test(whatsappNumber)) {
    return { error: "WhatsApp number must be 11 digits, e.g. 03001234567." };
  }
  if (email && !EMAIL_RE.test(email)) {
    return { error: "Enter a valid email address, or leave it blank." };
  }

  await connectToDatabase();

  if (email && (await Profile.exists({ email: email.toLowerCase(), _id: { $ne: userId } }))) {
    return { error: "An account with this email already exists." };
  }

  let profilePicUrl: string | null = null;
  if (profilePicFile && profilePicFile.size > 0) {
    if (profilePicFile.size > MAX_PROFILE_PIC_BYTES) {
      return { error: "Profile picture must be under 5MB." };
    }
    try {
      const buffer = Buffer.from(await profilePicFile.arrayBuffer());
      profilePicUrl = await uploadProfilePic(buffer, userId);
    } catch (err) {
      return {
        error: `Profile picture upload failed: ${err instanceof Error ? err.message : "unknown error"}`,
      };
    }
  }

  await Profile.updateOne(
    { _id: userId },
    {
      $set: {
        gender,
        city,
        whatsapp_number: whatsappNumber,
        profile_completed: true,
        ...(guardianName ? { guardian_name: guardianName } : {}),
        ...(email ? { email: email.toLowerCase() } : {}),
        ...(address ? { address } : {}),
        ...(profilePicUrl ? { profile_pic_url: profilePicUrl } : {}),
      },
    }
  );

  redirect("/dashboard");
}

export async function loginUser(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  // Shared by both the Member and Employee Login modes on /login - the
  // field is named "identifier" because it accepts either an email or a
  // phone number (see the Credentials provider's authorize() in src/auth.ts).
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!identifier || !password) {
    return { error: "Enter your email/ID and password." };
  }

  try {
    await signIn("credentials", { identifier, password, redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        return { error: "Incorrect email/ID or password." };
      }
      return { error: "Could not sign in. Please try again." };
    }
    throw error; // NEXT_REDIRECT - let Next.js handle the redirect
  }

  return {};
}

export async function logoutUser(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}

// Used by IdleLogout.tsx (client component) after a period of inactivity -
// same sign-out, different landing message.
export async function idleLogout(): Promise<void> {
  await signOut({ redirectTo: "/login?reason=idle" });
}

// Self-service password change from the admin header's "Change Password"
// dialog - checks the current password against the stored hash before
// writing a new one.
export async function changePassword(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const currentPassword = String(formData.get("current_password") ?? "");
  const newPassword = String(formData.get("new_password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "Fill in every field." };
  }
  if (newPassword.length < 8) {
    return { error: "New password must be at least 8 characters." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "New passwords do not match." };
  }

  const { userId } = await getSessionProfile();
  if (!userId) {
    return { error: "Your session has expired. Please sign in again." };
  }

  await connectToDatabase();
  const user = await Profile.findById(userId);
  if (!user) {
    return { error: "Your session has expired. Please sign in again." };
  }

  const matches = await bcrypt.compare(currentPassword, user.password_hash);
  if (!matches) {
    return { error: "Current password is incorrect." };
  }

  user.password_hash = await bcrypt.hash(newPassword, 10);
  await user.save();

  return { success: "Password updated." };
}
