import type { WingSide, UserRole } from "@/types/database.types";

export const SIGNUP_DEPOSIT_AMOUNT = 1000;

export const PAYMENT_ACCOUNTS = {
  easypaisa: {
    label: "Easypaisa",
    number: process.env.NEXT_PUBLIC_EASYPAISA_NUMBER ?? "03xx-xxxxxxx",
    title: process.env.NEXT_PUBLIC_EASYPAISA_TITLE ?? "Account Title Here",
  },
  jazzcash: {
    label: "JazzCash",
    number: process.env.NEXT_PUBLIC_JAZZCASH_NUMBER ?? "03xx-xxxxxxx",
    title: process.env.NEXT_PUBLIC_JAZZCASH_TITLE ?? "Account Title Here",
  },
} as const;

// Internal staff roles never go through the deposit/activation onboarding
// flow, and are the only roles with a real, user-chosen password - a
// plain member/GM/SM signs in with their referral code instead (see
// CODE_RE in src/auth.ts), so there is nothing for them to change.
// "owner" is the highest authority - above admin - and counts as staff
// too. Lives here (not src/lib/auth.ts, which pulls in Mongoose/
// next-auth) so client components can import it safely.
export const STAFF_ROLES: UserRole[] = ["admin", "accountant", "hr", "owner"];

export function isStaffRole(role: UserRole): boolean {
  return STAFF_ROLES.includes(role);
}

export const ROLE_LABELS: Record<string, string> = {
  user: "Member",
  accountant: "Accountant",
  admin: "Admin",
  hr: "HR",
  owner: "Owner",
};

export const GENDER_LABELS: Record<string, string> = {
  male: "Male",
  female: "Female",
};

// Badge color per role, used on the admin Users table. Owner gets black (the
// "highest authority" tone) to stand out from the brand-colored admin badge.
export const ROLE_BADGE_CLASSES: Record<string, string> = {
  owner: "bg-black text-white",
  admin: "bg-brand-100 text-brand-800",
  accountant: "bg-emerald-100 text-emerald-800",
  hr: "bg-slate-200 text-slate-700",
  user: "bg-slate-100 text-slate-600",
};

// Covers both profiles.status (pending_payment / active / rejected) and
// deposits.status (pending / approved / rejected) - "rejected" is shared,
// the rest don't collide, so one lookup table works for both.
export const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Pending Payment",
  active: "Active",
  rejected: "Rejected",
  pending: "Pending",
  approved: "Approved",
};

// Where each role's own profile-management page lives - used by the
// sidebar's clickable "signed in as" footer and by the header account
// menu, so every role (not just admin) lands on a real profile page.
//
// is_gm is a flag, not a role (see Profile.ts) - a staff account
// (accountant/hr/admin) can ALSO be a GM, with two fully separate
// sessions/logins: email+password opens their employee portal,
// their GM referral code opens /dashboard instead (see src/app/page.tsx,
// requireRole() and requireDashboardAccess() in auth.ts - both actively
// redirect a loginMode:"code" session away from the staff portals and
// back to /dashboard). So the *session's* loginMode, not just the
// stored role, decides where "Profile" must point: a code session
// always belongs on /dashboard/profile, no matter what role is stored
// on the profile - sending it anywhere else bounces straight back out.
export function profileHrefForRole(
  role: UserRole,
  loginMode?: "code" | "credentials" | null
): string {
  if (role !== "owner" && loginMode === "code") {
    return "/dashboard/profile";
  }

  switch (role) {
    case "admin":
    case "owner":
      return "/admin/profile";
    case "hr":
      return "/hr/profile";
    case "accountant":
      return "/accountant/profile";
    default:
      return "/dashboard/profile";
  }
}

export function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

// One param, not two - domain/register?ref=<ownerId><l|r> - so the
// share link doesn't spell out "&wing=left" for anyone glancing at the
// URL. Which wing a given link lands in is still exactly as deliberate as
// before: it's baked into which of the two links (left-card vs
// right-card) got shared, the system just no longer says so out loud.
export function buildReferralUrl(ownerId: string, wing: WingSide): string {
  return `${getAppUrl()}/register?ref=${ownerId}${wing === "left" ? "l" : "r"}`;
}
