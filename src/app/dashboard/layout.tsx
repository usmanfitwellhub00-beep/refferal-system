import { requireDashboardAccess } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { GMShell } from "@/components/dashboard/GMShell";
import { GMSidebar } from "@/components/dashboard/GMSidebar";
import { GMTopbar } from "@/components/dashboard/GMTopbar";
import { GMBottomNav } from "@/components/dashboard/GMBottomNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, loginMode } = await requireDashboardAccess();

  // GM and Sale Manager both get the full sidebar/topbar/bottom-nav shell
  // - the same chrome as the accountant and admin portals - since their
  // content is spread across several routes under /dashboard instead of
  // one long scrolling page (GM: /dashboard, /dashboard/links,
  // /dashboard/network, /dashboard/approved-users - SM: /dashboard/tree,
  // /dashboard/overview, /dashboard/links - see smNav.ts/gmNav.ts). is_gm
  // and is_sm are always mutually exclusive (see
  // updateChainRoleAction/approveSmPromotionAction), so this is never
  // both at once. Plain members only ever see their own two placements,
  // which comfortably fits on a single page, so they keep the plain
  // Navbar-only layout unchanged.
  if (!profile.is_gm && !profile.is_sm) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navbar profile={profile} homeHref="/dashboard" loginMode={loginMode} />
        <main className="w-full px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    );
  }

  // A plain string ("gm" | "sm"), never the nav items array itself - see
  // GMSidebar.tsx's variant prop comment for why.
  const variant = profile.is_sm ? "sm" : "gm";

  return (
    <GMShell>
      <GMSidebar profile={profile} loginMode={loginMode} variant={variant} />
      <div className="lg:ps-64">
        <GMTopbar profile={profile} loginMode={loginMode} />
        <main className="mx-auto w-full px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-6 2xl:max-w-[1680px]">
          {children}
        </main>
      </div>
      <GMBottomNav variant={variant} />
    </GMShell>
  );
}
