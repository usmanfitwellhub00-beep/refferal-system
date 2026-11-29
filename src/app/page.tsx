import { redirect } from "next/navigation";
import {
  getSessionProfile,
  isStaffRole,
  landingPathForRole,
  signOutOrphanedSession,
} from "@/lib/auth";

export default async function HomePage() {
  const { userId, profile, loginMode } = await getSessionProfile();

  if (userId && profile) {
    if (!isStaffRole(profile.role)) {
      if (profile.status === "pending_payment") redirect("/onboarding/payment");
      if (profile.status === "rejected") redirect("/onboarding/rejected");
      if (profile.status === "active" && !profile.profile_completed) {
        redirect("/onboarding/profile");
      }
    }

    // A GM who is also staff has two separate logins (see src/auth.ts) -
    // email+password as an employee, or their referral code as a GM -
    // and each one opens its own separate dashboard, never a merged
    // view. landingPathForRole() only knows the stored role, so a
    // GM-code sign-in is routed to /dashboard here regardless of role;
    // an email/phone+password sign-in still goes to the role's own
    // portal.
    redirect(loginMode === "code" ? "/dashboard" : landingPathForRole(profile.role));
  }

  if (userId && !profile) {
    // Session JWT exists but the profile doc is missing (deleted account,
    // or registration failed partway) - sign them back out rather than
    // stranding them.
    await signOutOrphanedSession();
  }

  // No session at all (or just signed out above) - go straight to the
  // login screen by default. There is no separate public landing page.
  redirect("/login");
}
