import { requireRole } from "@/lib/auth";
import { HRShell } from "@/components/hr/HRShell";
import { HRSidebar } from "@/components/hr/HRSidebar";
import { HRTopbar } from "@/components/hr/HRTopbar";
import { HRBottomNav } from "@/components/hr/HRBottomNav";

export default async function HrLayout({ children }: { children: React.ReactNode }) {
  const { profile, loginMode } = await requireRole(["hr", "admin"]);

  // Same sidebar/topbar/bottom-nav chrome as the accountant and admin
  // portals, instead of the plain shared Navbar - ready for HR workflows to
  // be added as their own sidebar items as each one ships (see
  // src/lib/hrNav.ts).
  return (
    <HRShell>
      <HRSidebar profile={profile} loginMode={loginMode} />
      <div className="lg:ps-64">
        <HRTopbar profile={profile} loginMode={loginMode} />
        <main className="mx-auto w-full px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-6 2xl:max-w-[1680px]">
          {children}
        </main>
      </div>
      <HRBottomNav profile={profile} />
    </HRShell>
  );
}
