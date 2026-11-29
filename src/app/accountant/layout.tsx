import { requireRole } from "@/lib/auth";
import { AccountantSidebar } from "@/components/accountant/AccountantSidebar";
import { AccountantTopbar } from "@/components/accountant/AccountantTopbar";
import { AccountantBottomNav } from "@/components/accountant/AccountantBottomNav";
import { AccountantShell } from "@/components/accountant/AccountantShell";

export default async function AccountantLayout({ children }: { children: React.ReactNode }) {
  const { profile, loginMode } = await requireRole(["accountant", "admin"]);

  return (
    <AccountantShell>
      {/* Same decorative brand-brown gradient blobs as admin/layout.tsx -
          kept identical so the two portals read as one consistent product,
          not two different apps. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 -start-24 h-96 w-96 rounded-full bg-brand-300/40 blur-3xl dark:bg-brand-700/12" />
        <div className="absolute top-1/3 -end-32 h-[28rem] w-[28rem] rounded-full bg-brand-200/50 blur-3xl dark:bg-brand-800/10" />
        <div className="absolute bottom-0 start-1/4 h-80 w-80 rounded-full bg-brand-400/20 blur-3xl dark:bg-brand-600/8" />
      </div>

      <AccountantSidebar profile={profile} loginMode={loginMode} />
      <div className="lg:ps-64">
        <AccountantTopbar profile={profile} loginMode={loginMode} />
        <main className="mx-auto w-full px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-6 2xl:max-w-[1680px]">
          {children}
        </main>
      </div>
      <AccountantBottomNav profile={profile} />
    </AccountantShell>
  );
}
