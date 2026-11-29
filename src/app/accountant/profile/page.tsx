// Thin role-gated wrapper around the shared ProfileOverview - see
// src/app/admin/profile/page.tsx for the sibling pages (hr,
// dashboard/member) and src/components/profile/ProfileOverview.tsx for
// the actual card markup shared by all of them.
import { requireRole } from "@/lib/auth";
import { ProfileOverview } from "@/components/profile/ProfileOverview";

export default async function AccountantProfilePage() {
  const { profile } = await requireRole(["accountant", "admin"]);
  return <ProfileOverview profile={profile} />;
}
