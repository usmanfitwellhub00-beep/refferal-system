// Thin role-gated wrapper around the shared ProfileOverview - see that
// component for the actual card markup (kept in one place so admin, hr,
// accountant and member profile pages stay pixel-identical).
import { requireRole } from "@/lib/auth";
import { ProfileOverview } from "@/components/profile/ProfileOverview";

export default async function AdminProfilePage() {
  const { profile } = await requireRole(["admin"]);
  return <ProfileOverview profile={profile} />;
}
