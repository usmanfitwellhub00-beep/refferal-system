// Thin wrapper around the shared ProfileOverview for plain members AND
// the GM (dashboard/layout.tsx branches chrome on profile.is_gm but both
// land here) - see src/app/admin/profile/page.tsx for the sibling staff
// pages and src/components/profile/ProfileOverview.tsx for the actual
// card markup shared by all of them.
import { requireDashboardAccess } from "@/lib/auth";
import { ProfileOverview } from "@/components/profile/ProfileOverview";

export default async function MemberProfilePage() {
  const { profile } = await requireDashboardAccess();
  return <ProfileOverview profile={profile} />;
}
