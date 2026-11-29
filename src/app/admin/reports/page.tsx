import { connectToDatabase } from "@/lib/mongodb";
import { CommissionLog } from "@/models/CommissionLog";
import { Profile } from "@/models/Profile";
import { toCommissionLogDTO } from "@/lib/mappers";
import { Card } from "@/components/ui/Card";
import { formatPKR } from "@/lib/utils";
import { Coins, Receipt, Trophy } from "lucide-react";

export default async function AdminReportsPage() {
  await connectToDatabase();

  let rows: ReturnType<typeof toCommissionLogDTO>[] = [];
  let loadError: string | null = null;

  try {
    const logDocs = await CommissionLog.find({}, "beneficiary_id source_pair_level amount").lean();
    rows = logDocs.map(toCommissionLogDTO);
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Could not load commission logs";
  }

  const totalPaid = rows.reduce((sum, r) => sum + Number(r.amount), 0);

  const byLevel = new Map<number, { count: number; amount: number }>();
  for (const r of rows) {
    const entry = byLevel.get(r.source_pair_level) ?? { count: 0, amount: 0 };
    entry.count += 1;
    entry.amount += Number(r.amount);
    byLevel.set(r.source_pair_level, entry);
  }
  const levels = [...byLevel.entries()].sort((a, b) => a[0] - b[0]);

  const byBeneficiary = new Map<string, number>();
  for (const r of rows) {
    byBeneficiary.set(
      r.beneficiary_id,
      (byBeneficiary.get(r.beneficiary_id) ?? 0) + Number(r.amount)
    );
  }
  const topIds = [...byBeneficiary.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);

  const profileDocs = topIds.length
    ? await Profile.find({ _id: { $in: topIds.map(([id]) => id) } }, "full_name email").lean()
    : [];
  const profileById = new Map(
    profileDocs.map((p) => [p._id.toString(), { full_name: p.full_name, email: p.email }])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Reports</h1>
        <p className="text-sm text-muted-foreground">Commission payouts across the whole network.</p>
      </div>

      {loadError && (
        <Card className="text-sm text-red-600">
          Could not load commission logs: {loadError}
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
            <Coins size={20} />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total commissions paid</p>
            <p className="text-2xl font-semibold text-foreground">{formatPKR(totalPaid)}</p>
          </div>
        </Card>
        <Card className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
            <Receipt size={20} />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Commission entries</p>
            <p className="text-2xl font-semibold text-foreground">{rows.length}</p>
          </div>
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <div className="border-b border-border px-4 py-3 text-sm font-semibold text-foreground">
          Payouts by level
        </div>
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-center">Level</th>
              <th className="px-4 py-3 text-center">Payouts</th>
              <th className="px-4 py-3 text-center">Total paid</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {levels.map(([level, entry]) => (
              <tr key={level}>
                <td className="px-4 py-3 text-center font-medium text-foreground">Level {level}</td>
                <td className="px-4 py-3 text-center text-muted-foreground">{entry.count}</td>
                <td className="px-4 py-3 text-center text-foreground">{formatPKR(entry.amount)}</td>
              </tr>
            ))}
            {levels.length === 0 && !loadError && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">
                  No commissions have been paid out yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <Card className="overflow-x-auto p-0">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3 text-sm font-semibold text-foreground">
          <Trophy size={16} className="text-brand-600" />
          Top earners
        </div>
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-center">Member</th>
              <th className="px-4 py-3 text-center">Total earned</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {topIds.map(([id, amount]) => {
              const p = profileById.get(id);
              return (
                <tr key={id}>
                  <td className="px-4 py-3 text-center">
                    <p className="font-medium text-foreground">{p?.full_name ?? "Unknown"}</p>
                    <p className="text-xs text-muted-foreground">{p?.email}</p>
                  </td>
                  <td className="px-4 py-3 text-center text-foreground">{formatPKR(amount)}</td>
                </tr>
              );
            })}
            {topIds.length === 0 && (
              <tr>
                <td colSpan={2} className="px-4 py-6 text-center text-muted-foreground">
                  No earners yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
