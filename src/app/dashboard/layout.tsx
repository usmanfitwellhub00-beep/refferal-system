import { requireDashboardAccess } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { GMShell } from "@/components/dashboard/GMShell";
import { GMSidebar } from "@/components/dashboard/GMSidebar";
import { GMTopbar } from "@/components/dashboard/GMTopbar";
import { GMBottomNav } from "@/components/dashboard/GMBottomNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, loginMode } = await requireDashboardAccess();

  // Only the GM gets the full sidebar/topbar/bottom-nav shell - the same
  // chrome as the accountant and admin portals - since their content
  // (notably the complete org-wide network tree) is spread across
  // /dashboard, /dashboard/links and /dashboard/network to avoid one long
  // scrolling page on both mobile and laptop. Plain members only ever see
  // their own two placements, which comfortably fits on a single page, so
  // they keep the plain Navbar-only layout unchanged.
  if (!profile.is_gm) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navbar profile={profile} homeHref="/dashboard" loginMode={loginMode} />
        <main className="w-full px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    );
  }

  return (
    <GMShell>
      <GMSidebar profile={profile} loginMode={loginMode} />
      <div className="lg:ps-64">
        <GMTopbar profile={profile} loginMode={loginMode} />
        <main className="mx-auto w-full px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-6 2xl:max-w-[1680px]">
          {children}
        </main>
      </div>
      <GMBottomNav />
    </GMShell>
  );
}
