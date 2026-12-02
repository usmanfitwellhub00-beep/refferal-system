import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { toProfileDTO } from "@/lib/mappers";
import type { Profile as ProfileDTO, UserRole } from "@/types/database.types";

export async function getSessionProfile(): Promise<{
  userId: string | null;
  profile: ProfileDTO | null;
  loginMode: "code" | "credentials" | null;
}> {
  const session = await auth();
  const userId = session?.user?.id ?? null;
  // Which credential shape this session's authorize() call matched - the
  // GM login code, or email/phone + password (see CODE_RE in
  // src/auth.ts) - so pages can tell a GM-code sign-in apart from an
  // employee sign-in for the SAME account. See requireRole() /
  // requireDashboardAccess() below and src/app/page.tsx.
  const loginMode = session?.user?.loginMode ?? null;

  if (!userId) return { userId: null, profile: null, loginMode: null };

  await connectToDatabase();
  const doc = await Profile.findById(userId).lean();

  if (!doc) return { userId, profile: null, loginMode };

  const profile = toProfileDTO(doc);

  // Hard-coded safety net: these emails are always treated as owner (the
  // highest authority, above admin) in the app, no matter what role/status
  // the profile document has. This exists because the DB row for the
  // owner's account kept drifting back to role="user" /
  // status="pending_payment" (stale data / a failed update), which sent it
  // through the onboarding gate. This makes that class of bug impossible
  // going forward - fix the DB row too when you can, but the app no longer
  // depends on it for this account.
  const FORCE_OWNER_EMAILS = ["m.mustafasohail@gmail.com"];

  if (profile.email && FORCE_OWNER_EMAILS.includes(profile.email.toLowerCase())) {
    return {
      userId,
      profile: { ...profile, role: "owner", status: "active" },
      loginMode,
    };
  }

  return { userId, profile, loginMode };
}

// Internal staff roles never go through the deposit/activation onboarding
// flow - their accounts are provisioned directly and can have their details
// filled in later without that blocking login. Only the "user" (referral /
// member) role is subject to the pending_payment / rejected onboarding gate.
// "owner" is the highest authority - above admin - and counts as staff too.
const STAFF_ROLES: UserRole[] = ["admin", "accountant", "hr", "owner"];

export function isStaffRole(role: UserRole): boolean {
  return STAFF_ROLES.includes(role);
}

// Where an authenticated, active user belongs based on their role. Owner
// shares the admin panel (it's the same dashboard, just with extra
// authority inside it - see requireRole()'s owner bypass below and the
// admin/owner-only controls in the Users page).
export function landingPathForRole(role: UserRole): string {
  switch (role) {
    case "owner":
    case "admin":
      return "/admin";
    case "accountant":
      return "/accountant";
    case "hr":
      return "/hr";
    case "user":
    default:
      return "/dashboard";
  }
}

// Every non-public page in a protected section should start with this.
// Redirects unauthenticated visitors to /login, routes anyone whose account
// isn't active yet back into onboarding - unless they're staff, in which
// case the onboarding gate never applies - and only lets the given roles
// through. Owner is the highest authority and bypasses the roles check
// entirely: it can open any requireRole()-protected page regardless of
// which roles that page lists.
export async function requireRole(roles: UserRole[]): Promise<{
  userId: string;
  profile: ProfileDTO;
  loginMode: "code" | "credentials" | null;
}> {
  const { userId, profile, loginMode } = await getSessionProfile();

  if (!userId || !profile) {
    redirect("/login");
  }

  if (!isStaffRole(profile.role)) {
    if (profile.status === "pending_payment") {
      redirect("/onboarding/payment");
    }

    if (profile.status === "rejected") {
      redirect("/onboarding/rejected");
    }
  }

  // A GM who is also staff signs in two separate ways - email+password as
  // an employee, or their referral code as a GM (see src/auth.ts) - and
  // the client wants those to open two fully separate dashboards, never
  // one merged view. requireRole() guards the staff portals (accountant/
  // hr/admin), so a session that authenticated via the GM code never
  // belongs in a staff portal even when the profile's stored role would
  // otherwise let it through - send it to the GM dashboard instead.
  // Owner always bypasses (see the check below), so it's excluded here.
  if (profile.role !== "owner" && loginMode === "code") {
    redirect("/dashboard");
  }

  if (profile.role !== "owner" && !roles.includes(profile.role)) {
    redirect(landingPathForRole(profile.role));
  }

  return { userId, profile, loginMode };
}

// Guards /dashboard specifically - the GM sidebar dashboard (is_gm
// accounts) and the plain member page (role: "user" accounts) both live
// here. A staff-GM (role accountant/hr/admin + is_gm) only belongs here
// when THIS session authenticated via their GM login code - if they
// signed in with email+password instead, that's their employee session
// and they belong in their own staff portal, same as requireRole() above
// sends a GM-code session away from the staff portals. Keeps the two
// logins opening two fully separate dashboards, never one merged view.
export async function requireDashboardAccess(): Promise<{
  userId: string;
  profile: ProfileDTO;
  loginMode: "code" | "credentials" | null;
}> {
  const { userId, profile, loginMode } = await getSessionProfile();

  if (!userId || !profile) {
    redirect("/login");
  }

  if (!isStaffRole(profile.role)) {
    if (profile.status === "pending_payment") {
      redirect("/onboarding/payment");
    }

    if (profile.status === "rejected") {
      redirect("/onboarding/rejected");
    }
  }

  if (profile.role === "user" && !profile.profile_completed) {
    redirect("/onboarding/profile");
  }

  const belongsHere =
    profile.role === "owner" ||
    profile.role === "user" ||
    ((profile.is_gm || profile.is_sm) && loginMode === "code");

  if (!belongsHere) {
    redirect(landingPathForRole(profile.role));
  }

  return { userId, profile, loginMode };
}

// For onboarding pages: must be authenticated, but must NOT be active yet,
// and must NOT be staff - staff accounts never see onboarding at all.
export async function requireOnboarding(): Promise<{
  userId: string;
  profile: ProfileDTO;
}> {
  const { userId, profile } = await getSessionProfile();

  if (!userId || !profile) {
    redirect("/login");
  }

  if (isStaffRole(profile.role)) {
    redirect(landingPathForRole(profile.role));
  }

  if (profile.status === "active") {
    // A freshly-approved member isn't done yet - they still owe the
    // "complete your profile" step (see requireProfileCompletion() below)
    // before /dashboard is any use to them.
    redirect(profile.profile_completed ? landingPathForRole(profile.role) : "/onboarding/profile");
  }

  return { userId, profile };
}

// Gates /onboarding/profile: must be authenticated, a non-staff member
// whose deposit has been approved (status "active"), and not already
// done with this step. Mirrors requireOnboarding()'s shape above.
export async function requireProfileCompletion(): Promise<{
  userId: string;
  profile: ProfileDTO;
}> {
  const { userId, profile } = await getSessionProfile();

  if (!userId || !profile) {
    redirect("/login");
  }

  if (isStaffRole(profile.role)) {
    redirect(landingPathForRole(profile.role));
  }

  if (profile.status === "pending_payment") {
    redirect("/onboarding/payment");
  }

  if (profile.status === "rejected") {
    redirect("/onboarding/rejected");
  }

  if (profile.profile_completed) {
    redirect("/dashboard");
  }

  return { userId, profile };
}

// A NextAuth session JWT can reference a profile that no longer exists
// (deleted account, or the register-time transaction failed partway) -
// signs it back out rather than stranding the visitor. Used from the home
// page only.
export async function signOutOrphanedSession(): Promise<void> {
  await signOut({ redirect: false });
}
