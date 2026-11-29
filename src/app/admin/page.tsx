import Link from "next/link";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { Deposit } from "@/models/Deposit";
import { CommissionLog } from "@/models/CommissionLog";
import { toDepositDTO } from "@/lib/mappers";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageGuide } from "@/components/ui/PageGuide";
import { StatCard } from "@/components/ui/StatCard";
import { Tr } from "@/components/i18n/Tr";
import { formatPKR, formatDateTime } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";
import {
  Users,
  UserCheck,
  Clock,
  Coins,
  UserCog,
  ListTree,
  Wallet,
  BarChart3,
  Inbox,
  ArrowRight,
} from "lucide-react";

const QUICK_ACTIONS = [
  { href: "/admin/users", labelKey: "dashboard.manageUsers", icon: Users },
  { href: "/admin/network", labelKey: "dashboard.viewHierarchy", icon: ListTree },
  { href: "/admin/deposits", labelKey: "dashboard.reviewDeposits", icon: Wallet },
  { href: "/admin/reports", labelKey: "dashboard.openReports", icon: BarChart3 },
] as const;

export default async function AdminOverviewPage() {
  const { profile: me } = await getSessionProfile();
  await connectToDatabase();

  const [totalUsers, activeUsers, pendingDeposits, accountant, adminCount, commissionAgg, recentDepositDocs] =
    await Promise.all([
      Profile.countDocuments({ role: "user" }),
      Profile.countDocuments({ role: "user", status: "active" }),
      Deposit.countDocuments({ status: "pending" }),
      Profile.findOne({ role: "accountant" }, "full_name email").lean(),
      Profile.countDocuments({ role: "admin" }),
      CommissionLog.aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }]),
      Deposit.find().sort({ created_at: -1 }).limit(5).lean(),
    ]);

  const totalCommissionsPaid = commissionAgg[0]?.total ?? 0;
  const recentDeposits = recentDepositDocs.map(toDepositDTO);

  const recentUserIds = [...new Set(recentDeposits.map((d) => d.user_id))];
  const recentProfileDocs = recentUserIds.length
    ? await Profile.find({ _id: { $in: recentUserIds } }, "full_name email").lean()
    : [];
  const recentProfileById = new Map(
    recentProfileDocs.map((p) => [p._id.toString(), { full_name: p.full_name, email: p.email }])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">
          <Tr k="dashboard.welcomeBack" />
          {me ? `, ${me.full_name.split(" ")[0]}` : ""}
        </h1>
        <p className="text-sm text-muted-foreground">
          <Tr k="dashboard.summary" />
        </p>
      </div>

      <PageGuide>
        <p>
          <Tr k="dashboard.guideIntro" />
        </p>
        <p>
          <Tr k="dashboard.guideHint" />
        </p>
      </PageGuide>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label={<Tr k="dashboard.totalMembers" />} value={totalUsers} />
        <StatCard icon={UserCheck} label={<Tr k="dashboard.activeMembers" />} value={activeUsers} />
        <StatCard
          icon={Clock}
          label={<Tr k="dashboard.pendingDeposits" />}
          value={pendingDeposits}
          extra={
            pendingDeposits > 0 && (
              <Link
                href="/admin/deposits"
                className="mt-1 inline-block text-xs font-medium text-brand-700 underline"
              >
                <Tr k="dashboard.reviewNow" />
              </Link>
            )
          }
        />
        <StatCard icon={Coins} label={<Tr k="dashboard.totalCommissionsPaid" />} value={formatPKR(totalCommissionsPaid)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
            <UserCog size={20} />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              <Tr k="dashboard.currentAccountant" />
            </p>
            {accountant ? (
              <p className="mt-1 text-base font-semibold text-foreground">
                {accountant.full_name}{" "}
                <span className="font-normal text-muted-foreground">· {accountant.email}</span>
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                <Tr k="dashboard.noOneAssigned" />{" "}
                <Link href="/admin/users" className="font-medium text-brand-700 underline">
                  <Tr k="dashboard.promoteSomeone" />
                </Link>
              </p>
            )}
          </div>
        </Card>
        <Card className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black text-white">
            <UserCog size={20} />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              <Tr k="dashboard.admins" />
            </p>
            <p className="mt-1 text-base font-semibold text-foreground">
              {adminCount} <Tr k="dashboard.active" />
            </p>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-0 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold text-foreground">
              <Tr k="dashboard.recentActivity" />
            </h2>
            <Link
              href="/admin/deposits"
              className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline dark:text-brand-300"
            >
              <Tr k="dashboard.viewAll" /> <ArrowRight size={12} />
            </Link>
          </div>

          {recentDeposits.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-500">
                <Inbox size={22} />
              </div>
              <p className="text-sm font-medium text-foreground">
                <Tr k="dashboard.noEntriesYet" />
              </p>
              <p className="text-xs text-muted-foreground">
                <Tr k="dashboard.depositsWillShow" />
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {recentDeposits.map((deposit) => {
                const profile = recentProfileById.get(deposit.user_id);
                return (
                  <li key={deposit.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {profile?.full_name ?? <Tr k="dashboard.unknownMember" />}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(deposit.created_at)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-sm text-foreground">{formatPKR(deposit.amount)}</span>
                      <Badge status={deposit.status} label={STATUS_LABELS[deposit.status] ?? deposit.status} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="p-0">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold text-foreground">
              <Tr k="dashboard.quickActions" />
            </h2>
          </div>
          <div className="space-y-2 p-3">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand-300 hover:bg-brand-50"
                >
                  <Icon size={16} className="shrink-0 text-brand-600" />
                  <Tr k={action.labelKey} />
                </Link>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
