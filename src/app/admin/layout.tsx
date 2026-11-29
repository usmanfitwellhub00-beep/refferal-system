import { requireRole } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { AdminBottomNav } from "@/components/admin/AdminBottomNav";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile, loginMode } = await requireRole(["admin"]);

  return (
    <AdminShell>
      <AdminSidebar profile={profile} loginMode={loginMode} />
      <div className="lg:ps-64">
        <AdminTopbar profile={profile} loginMode={loginMode} />
        <main className="mx-auto w-full px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-6 2xl:max-w-[1680px]">
          {children}
        </main>
      </div>
      <AdminBottomNav profile={profile} />
    </AdminShell>
  );
}
