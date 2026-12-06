import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Wallet } from "@/models/Wallet";
import { toWalletDTO } from "@/lib/mappers";
import { StatCard } from "@/components/ui/StatCard";
import { PageGuide } from "@/components/ui/PageGuide";
import { Tr } from "@/components/i18n/Tr";
import { formatPKR } from "@/lib/utils";
import { LoginCodeCard } from "@/components/dashboard/LoginCodeCard";
import { StepProgressCard } from "@/components/dashboard/StepProgressCard";
import { getStepProgress } from "@/lib/steps";
import { getOpenSmSlots } from "@/actions/salesManager";
import { AddPrepaidMemberDialog } from "@/components/dashboard/AddPrepaidMemberDialog";
import { SmTopupDialog } from "@/components/dashboard/SmTopupDialog";
import { Wallet as WalletIcon, ArrowDownToLine, TrendingUp } from "lucide-react";

// Sale Manager's balances/seats page - their landing page is now the
// hierarchy tree instead (see /dashboard/tree and SM_NAV_ITEMS in
// src/lib/smNav.ts), so this is only ever reached via its own sidebar
// tab, never automatically. GM-only and plain-member accounts never see
// this route - they keep their own pages (dashboard/page.tsx and
// dashboard/network/page.tsx).
export default async function DashboardOverviewPage() {
  const { userId, profile } = await getSessionProfile();

  if (!profile?.is_sm || profile.is_gm) {
    redirect("/dashboard");
  }

  await connectToDatabase();

  const [walletDoc, stepProgress, smSlots] = await Promise.all([
    Wallet.findOne({ user_id: userId }).lean(),
    getStepProgress(userId!),
    getOpenSmSlots(),
  ]);
  const wallet = walletDoc ? toWalletDTO(walletDoc) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground"><Tr k="dashboard.overviewTitle" /></h1>
        <p className="text-sm text-muted-foreground">
          <Tr k="dashboard.overviewSubtitle" />
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <AddPrepaidMemberDialog seatsRemaining={profile.sm_seats_remaining} slots={smSlots} />
        {profile.status === "active" && (
          <SmTopupDialog seatsRemaining={profile.sm_seats_remaining} stepProgress={stepProgress} />
        )}
      </div>

      <PageGuide title={<Tr k="common.howThisPageWorks" />}>
        <p>
          <Tr k="dashboard.guideBalanceNote" />
        </p>
        <p><Tr k="dashboard.guideSmSeats" /></p>
      </PageGuide>

      {profile.referral_code && <LoginCodeCard code={profile.referral_code} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={WalletIcon} label={<Tr k="dashboard.mainBalance" />} value={formatPKR(wallet?.main_balance ?? 0)} />
        <StatCard
          icon={ArrowDownToLine}
          label={<Tr k="dashboard.withdrawable" />}
          value={formatPKR(wallet?.withdrawable_balance ?? 0)}
        />
        <StatCard icon={TrendingUp} label={<Tr k="dashboard.totalEarned" />} value={formatPKR(wallet?.total_earned ?? 0)} />
      </div>

      <StepProgressCard progress={stepProgress} />
    </div>
  );
}
