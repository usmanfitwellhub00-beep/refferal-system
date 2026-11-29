import { connectToDatabase } from "@/lib/mongodb";
import { CommissionLog } from "@/models/CommissionLog";
import { Profile } from "@/models/Profile";
import { toCommissionLogDTO } from "@/lib/mappers";
import { commissionAmountForLevel } from "@/lib/commission";
import { Card } from "@/components/ui/Card";
import { PageGuide } from "@/components/ui/PageGuide";
import { formatPKR, formatDateTime } from "@/lib/utils";
import { Coins, Receipt, Users } from "lucide-react";

const LEVELS = Array.from({ length: 16 }, (_, i) => i + 1);

export default async function AdminCommissionsPage() {
  await connectToDatabase();

  let recentLogs: ReturnType<typeof toCommissionLogDTO>[] = [];
  let totalPaid = 0;
  let totalCount = 0;
  let distinctBeneficiaries = 0;
  let loadError: string | null = null;

  try {
    const [recentDocs, totalAgg, countAgg, totalCountResult] = await Promise.all([
      CommissionLog.find().sort({ created_at: -1 }).limit(50).lean(),
      CommissionLog.aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }]),
      CommissionLog.aggregate([{ $group: { _id: "$beneficiary_id" } }, { $count: "n" }]),
      CommissionLog.countDocuments(),
    ]);
    recentLogs = recentDocs.map(toCommissionLogDTO);
    totalPaid = totalAgg[0]?.total ?? 0;
    distinctBeneficiaries = countAgg[0]?.n ?? 0;
    totalCount = totalCountResult;
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Could not load commission data";
  }

  const personIds = [
    ...new Set(
      recentLogs.flatMap((log) => [log.beneficiary_id, log.source_user_id].filter(Boolean) as string[])
    ),
  ];
  const personDocs = personIds.length
    ? await Profile.find({ _id: { $in: personIds } }, "full_name").lean()
    : [];
  const nameById = new Map(personDocs.map((p) => [p._id.toString(), p.full_name]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Commission Management</h1>
        <p className="text-sm text-muted-foreground">
          How the referral pairing bonus is calculated, and the most recent payouts.
        </p>
      </div>

      <PageGuide title="How commissions work" defaultOpen>
        <p>
          <strong>Level 1 - direct pair bonus:</strong> whenever a member gets a new person
          placed under their own left leg <em>and</em> their own right leg each has at least
          that many, a pair completes and they earn a flat{" "}
          <strong>{formatPKR(commissionAmountForLevel(1))}</strong>.
        </p>
        <p>
          <strong>Levels 2-16 - matching bonus:</strong> the same left/right pairing check also
          runs for every ancestor up the tree (not just the direct parent), up to 16 levels up -
          each level pays less the further it is from where the new member was placed (see the
          table below).
        </p>
        <p>
          Only <strong>members</strong> placed in the referral tree are eligible - staff accounts
          (accountant, admin, HR, owner) aren&apos;t part of the binary tree and never receive
          pairing commissions. Payouts are fully automatic: the instant a qualifying pair
          completes during someone&apos;s registration, the amount is logged below and credited
          straight to the beneficiary&apos;s wallet - unlike deposits, there is no manual
          approval step here.
        </p>
      </PageGuide>

      {loadError && (
        <Card className="text-sm text-red-600">Could not load commission data: {loadError}</Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
            <Coins size={20} />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total paid out</p>
            <p className="text-2xl font-semibold text-foreground">{formatPKR(totalPaid)}</p>
          </div>
        </Card>
        <Card className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
            <Receipt size={20} />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Commission payouts</p>
            <p className="text-2xl font-semibold text-foreground">{totalCount}</p>
          </div>
        </Card>
        <Card className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
            <Users size={20} />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Members who&apos;ve earned</p>
            <p className="text-2xl font-semibold text-foreground">{distinctBeneficiaries}</p>
          </div>
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold text-foreground">Payout rate by level</h2>
          <p className="text-xs text-muted-foreground">
            Fixed in the commission engine - not editable from here.
          </p>
        </div>
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-center">Level</th>
              <th className="px-4 py-3 text-center">Type</th>
              <th className="px-4 py-3 text-end">Amount per pair</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {LEVELS.map((level) => (
              <tr key={level}>
                <td className="px-4 py-3 text-center font-medium text-foreground">Level {level}</td>
                <td className="px-4 py-3 text-center text-muted-foreground">
                  {level === 1 ? "Direct pair bonus" : "Matching bonus"}
                </td>
                <td className="px-4 py-3 text-end font-medium text-foreground">
                  {formatPKR(commissionAmountForLevel(level))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="overflow-x-auto p-0">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold text-foreground">Recent payouts</h2>
          <p className="text-xs text-muted-foreground">
            Most recent {recentLogs.length} commission transaction{recentLogs.length === 1 ? "" : "s"}.
          </p>
        </div>
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-center">Beneficiary (earned)</th>
              <th className="px-4 py-3 text-center">Triggered by</th>
              <th className="px-4 py-3 text-center">Level</th>
              <th className="px-4 py-3 text-end">Amount</th>
              <th className="px-4 py-3 text-center">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {recentLogs.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-3 text-center font-medium text-foreground">
                  {nameById.get(log.beneficiary_id) ?? "Unknown member"}
                </td>
                <td className="px-4 py-3 text-center text-muted-foreground">
                  {log.source_user_id ? nameById.get(log.source_user_id) ?? "Unknown member" : "-"}
                </td>
                <td className="px-4 py-3 text-center text-muted-foreground">Level {log.source_pair_level}</td>
                <td className="px-4 py-3 text-end font-medium text-foreground">
                  {formatPKR(log.amount)}
                </td>
                <td className="px-4 py-3 text-center text-muted-foreground">{formatDateTime(log.created_at)}</td>
              </tr>
            ))}
            {recentLogs.length === 0 && !loadError && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                  No commissions have been paid out yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
