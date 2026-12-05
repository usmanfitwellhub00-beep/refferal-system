import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Wallet } from "@/models/Wallet";
import { ReferralLink } from "@/models/ReferralLink";
import { toWalletDTO } from "@/lib/mappers";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { PageGuide } from "@/components/ui/PageGuide";
import { formatPKR } from "@/lib/utils";
import { buildReferralUrl } from "@/lib/constants";
import { isLinkTimedOut, isUsedLinkOrphaned } from "@/lib/referralLinks";
import { getDirectChildren } from "@/lib/subtree";
import { ReferralLinkCard } from "@/components/dashboard/ReferralLinkCard";
import { LoginCodeCard } from "@/components/dashboard/LoginCodeCard";
import { StepProgressCard } from "@/components/dashboard/StepProgressCard";
import { TreeFullscreenPanel } from "@/components/network/TreeFullscreenPanel";
import { buildTree, type MiniProfile } from "@/lib/networkTree";
import { getStepProgress } from "@/lib/steps";
import { getOpenSmSlots } from "@/actions/salesManager";
import { AddPrepaidMemberDialog } from "@/components/dashboard/AddPrepaidMemberDialog";
import { SmTopupDialog } from "@/components/dashboard/SmTopupDialog";
import { RequestSmPromotionCard } from "@/components/dashboard/RequestSmPromotionCard";
import type { BinaryTreeNode as BinaryTreeNodeDTO } from "@/types/database.types";
import { Wallet as WalletIcon, ArrowDownToLine, TrendingUp, Crown, Link2Off } from "lucide-react";

export default async function DashboardPage() {
  const { userId, profile } = await getSessionProfile();
  await connectToDatabase();

  const isGM = Boolean(profile?.is_gm);
  const isSM = Boolean(profile?.is_sm);

  // An SM's own landing page is now the hierarchy tree, not this
  // combined overview+tree page - see /dashboard/tree, /dashboard/overview
  // and SM_NAV_ITEMS in src/lib/smNav.ts. is_gm/is_sm are always mutually
  // exclusive (see updateChainRoleAction/approveSmPromotionAction), so
  // everything below this point only ever runs for a GM or a plain
  // member.
  if (isSM && !isGM) {
    redirect("/dashboard/tree");
  }

  const [walletDoc, stepProgress, smSlots] = await Promise.all([
    Wallet.findOne({ user_id: userId }).lean(),
    getStepProgress(userId!),
    isSM ? getOpenSmSlots() : Promise.resolve([]),
  ]);
  const wallet = walletDoc ? toWalletDTO(walletDoc) : null;

  // Shown on BOTH the GM branch below and the regular-member return
  // further down - is_sm is a separate flag from is_gm (same pattern:
  // see Profile.ts), so either kind of account can have prepaid seats to
  // use.
  const smAddMemberCard = isSM ? (
    <AddPrepaidMemberDialog seatsRemaining={profile!.sm_seats_remaining} slots={smSlots} />
  ) : null;

  // Only an EXISTING Sale Manager can pay extra for more seats here -
  // see submitSmTopupDeposit in src/actions/dashboard.ts. Becoming an SM
  // in the first place is a separate, admin-approved request (see
  // smPromotionCard just below), never a self-serve payment.
  const smTopupCard =
    profile?.status === "active" && isSM ? (
      <SmTopupDialog seatsRemaining={profile.sm_seats_remaining} stepProgress={stepProgress} />
    ) : null;

  // Only a GM (not yet SM) can ask to be promoted - per the client's
  // explicit rule, GM is the only account type that can become an SM,
  // and only through this admin-reviewed request (see
  // requestSmPromotionAction in src/actions/salesManager.ts). role
  // "user" only - a staff account that's ALSO a GM keeps its separate,
  // immediate-access combo (see createPersonAction) and isn't part of
  // this payment-gated promotion flow.
  const smPromotionCard =
    isGM && !isSM && profile?.role === "user" && profile?.status === "active" ? (
      <RequestSmPromotionCard alreadyRequested={Boolean(profile?.sm_promotion_requested)} />
    ) : null;

  // The GM's overview page only covers balances/progress - their referral
  // links and the full org-wide network tree each get their own route (see
  // /dashboard/links and /dashboard/network, reached via GMSidebar /
  // GMBottomNav) so this page, and the queries behind it, stay light on
  // every visit instead of loading the entire network every time.
  if (isGM) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold text-foreground">
            Welcome, {profile!.full_name}
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              <Crown size={12} />
              GM
            </span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Your balances and progress - see the Referral Links and Network tabs for the rest.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {smAddMemberCard}
          {smTopupCard}
          {smPromotionCard}
        </div>

        <PageGuide title="How this page works">
          <p>
            Your balances update automatically as commissions are earned - see src/lib/commission.ts
            for how each payout is calculated.
          </p>
          <p>
            As the GM, your referral links and the complete network tree now live in their own
            tabs (left on desktop, bottom on mobile) so this page stays quick to scan.
          </p>
        </PageGuide>

        {profile?.referral_code && <LoginCodeCard code={profile.referral_code} />}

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

  const [linkDocs] = await Promise.all([ReferralLink.find({ owner_id: userId }).lean()]);
  const leftLink = linkDocs.find((l) => l.wing === "left") ?? null;
  const rightLink = linkDocs.find((l) => l.wing === "right") ?? null;
  const [leftOrphaned, rightOrphaned] = await Promise.all([
    leftLink ? isUsedLinkOrphaned(userId!, "left", leftLink) : Promise.resolve(false),
    rightLink ? isUsedLinkOrphaned(userId!, "right", rightLink) : Promise.resolve(false),
  ]);

  // Per the client's original requirement: a plain member only ever sees
  // the next person placed directly under them on each wing - never that
  // person's own downline, and never their own upline. getDirectChildren
  // enforces this by what it fetches (one level deep, nothing more), not
  // by extra filtering on the result - see src/lib/subtree.ts.
  const networkHeading = "Your left and right picks";
  const networkEmptyMessage =
    "You haven't placed anyone yet - share your left and right links below.";

  const { treeRows, profileById } = userId
    ? await getDirectChildren(userId)
    : { treeRows: [] as BinaryTreeNodeDTO[], profileById: new Map<string, MiniProfile>() };
  const treeRoots = buildTree(treeRows, profileById);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold text-foreground">
          Welcome, {profile!.full_name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Share your left and right wing links to grow your team.
        </p>
      </div>

      <div>
        <div className="mb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-foreground">{networkHeading}</h2>
          <span className="text-xs text-muted-foreground">
            {treeRows.length > 1
              ? "The member you placed on each wing - not anyone further down their own team."
              : networkEmptyMessage}
          </span>
        </div>
        <TreeFullscreenPanel roots={treeRoots} emptyMessage={networkEmptyMessage} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {smAddMemberCard}
        {smTopupCard}
        {smPromotionCard}
      </div>

      <PageGuide title="How this page works">
        <p>
          Your balances update automatically as commissions are earned - see src/lib/commission.ts
          for how each payout is calculated.
        </p>
        <p>Share the left/right links below to place new members under you - each link can only be used once.</p>
      </PageGuide>

      {profile?.referral_code && <LoginCodeCard code={profile.referral_code} />}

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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {leftLink ? (
          <ReferralLinkCard
            wing="left"
            url={buildReferralUrl(userId!, "left")}
            usesCount={leftLink.uses_count}
            isUsed={leftLink.is_expired}
            isTimedOut={isLinkTimedOut(leftLink)}
            canRegenerate={isLinkTimedOut(leftLink) || leftOrphaned}
          />
        ) : (
          <Card className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Link2Off size={18} />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Left wing link</p>
              <p className="mt-1 text-sm text-muted-foreground">Not generated yet.</p>
            </div>
          </Card>
        )}
        {rightLink ? (
          <ReferralLinkCard
            wing="right"
            url={buildReferralUrl(userId!, "right")}
            usesCount={rightLink.uses_count}
            isUsed={rightLink.is_expired}
            isTimedOut={isLinkTimedOut(rightLink)}
            canRegenerate={isLinkTimedOut(rightLink) || rightOrphaned}
          />
        ) : (
          <Card className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Link2Off size={18} />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Right wing link</p>
              <p className="mt-1 text-sm text-muted-foreground">Not generated yet.</p>
            </div>
          </Card>
        )}
      </div>

    </div>
  );
}
