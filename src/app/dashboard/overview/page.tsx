import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Wallet } from "@/models/Wallet";
import { toWalletDTO } from "@/lib/mappers";
import { StatCard } from "@/components/ui/StatCard";
import { PageGuide } from "@/components/ui/PageGuide";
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
        <h1 className="text-2xl font-semibold text-foreground">Overview</h1>
        <p className="text-sm text-muted-foreground">
          Your balances and seats - see the Network tab for your full hierarchy.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <AddPrepaidMemberDialog seatsRemaining={profile.sm_seats_remaining} slots={smSlots} />
        {profile.status === "active" && (
          <SmTopupDialog seatsRemaining={profile.sm_seats_remaining} stepProgress={stepProgress} />
        )}
      </div>

      <PageGuide title="How this page works">
        <p>
          Your balances update automatically as commissions are earned - see src/lib/commission.ts
          for how each payout is calculated.
        </p>
        <p>Add prepaid members directly with your paid seats, or top up for more seats any time.</p>
      </PageGuide>

      {profile.referral_code && <LoginCodeCard code={profile.referral_code} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={WalletIcon} label="Main balance" value={formatPKR(wallet?.main_balance ?? 0)} />
        <StatCard
          icon={ArrowDownToLine}
          label="Withdrawable"
          value={formatPKR(wallet?.withdrawable_balance ?? 0)}
        />
        <StatCard icon={TrendingUp} label="Total earned" value={formatPKR(wallet?.total_earned ?? 0)} />
      </div>

      <StepProgressCard progress={stepProgress} />
    </div>
  );
}
