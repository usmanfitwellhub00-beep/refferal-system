import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Wallet } from "@/models/Wallet";
import { ReferralLink } from "@/models/ReferralLink";
import { BinaryTreeNode } from "@/models/BinaryTreeNode";
import { Profile } from "@/models/Profile";
import { toWalletDTO, toBinaryTreeNodeDTO } from "@/lib/mappers";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { PageGuide } from "@/components/ui/PageGuide";
import { formatPKR } from "@/lib/utils";
import { buildReferralUrl } from "@/lib/constants";
import { isLinkTimedOut, isUsedLinkOrphaned } from "@/lib/referralLinks";
import { ReferralLinkCard } from "@/components/dashboard/ReferralLinkCard";
import { LoginCodeCard } from "@/components/dashboard/LoginCodeCard";
import { StepProgressCard } from "@/components/dashboard/StepProgressCard";
import { NetworkTreeView } from "@/components/network/NetworkTreeView";
import { buildTree, type MiniProfile } from "@/lib/networkTree";
import { getStepProgress } from "@/lib/steps";
import type { BinaryTreeNode as BinaryTreeNodeDTO } from "@/types/database.types";
import { Wallet as WalletIcon, ArrowDownToLine, TrendingUp, Crown, Link2Off } from "lucide-react";

export default async function DashboardPage() {
  const { userId, profile } = await getSessionProfile();
  await connectToDatabase();

  const isGM = Boolean(profile?.is_gm);

  const [walletDoc, stepProgress] = await Promise.all([
    Wallet.findOne({ user_id: userId }).lean(),
    getStepProgress(userId!),
  ]);
  const wallet = walletDoc ? toWalletDTO(walletDoc) : null;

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

        <div className="grid gap-4 sm:grid-cols-3">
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

  const [linkDocs, myNode] = await Promise.all([
    ReferralLink.find({ owner_id: userId }).lean(),
    BinaryTreeNode.findOne({ user_id: userId }).lean(),
  ]);
  const leftLink = linkDocs.find((l) => l.wing === "left") ?? null;
  const rightLink = linkDocs.find((l) => l.wing === "right") ?? null;
  const [leftOrphaned, rightOrphaned] = await Promise.all([
    leftLink ? isUsedLinkOrphaned(userId!, "left", leftLink) : Promise.resolve(false),
    rightLink ? isUsedLinkOrphaned(userId!, "right", rightLink) : Promise.resolve(false),
  ]);

  let treeRows: BinaryTreeNodeDTO[] = [];
  let profileById = new Map<string, MiniProfile>();
  const networkHeading = "Your network";
  const networkEmptyMessage =
    "You haven't placed anyone yet - share your left and right links above.";

  if (userId) {
    const childDocs = await BinaryTreeNode.find({ parent_id: userId }).lean();
    treeRows = childDocs.map(toBinaryTreeNodeDTO);
    const childUserIds = treeRows.map((n) => n.user_id);
    const profileDocs = childUserIds.length
      ? await Profile.find({ _id: { $in: childUserIds } }, "full_name email status role").lean()
      : [];
    profileById = new Map(
      profileDocs.map((p) => [
        p._id.toString(),
        {
          id: p._id.toString(),
          full_name: p.full_name,
          email: p.email,
          status: p.status,
          role: p.role,
        },
      ])
    );
  }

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

      <PageGuide title="How this page works">
        <p>
          Your balances update automatically as commissions are earned - see src/lib/commission.ts
          for how each payout is calculated.
        </p>
        <p>Share the left/right links below to place new members under you - each link can only be used once.</p>
      </PageGuide>

      {profile?.referral_code && <LoginCodeCard code={profile.referral_code} />}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={WalletIcon} label="Main balance" value={formatPKR(wallet?.main_balance ?? 0)} />
        <StatCard
          icon={ArrowDownToLine}
          label="Withdrawable"
          value={formatPKR(wallet?.withdrawable_balance ?? 0)}
        />
        <StatCard icon={TrendingUp} label="Total earned" value={formatPKR(wallet?.total_earned ?? 0)} />
      </div>

      <StepProgressCard progress={stepProgress} />

      <div className="grid gap-4 sm:grid-cols-2">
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

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">{networkHeading}</h2>
          <span className="text-xs text-muted-foreground">
            Only your direct left/right placements are shown here.
          </span>
        </div>
        <NetworkTreeView roots={treeRoots} emptyMessage={networkEmptyMessage} />
      </Card>
    </div>
  );
}
