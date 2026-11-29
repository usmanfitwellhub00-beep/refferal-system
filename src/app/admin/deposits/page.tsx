import { connectToDatabase } from "@/lib/mongodb";
import { Deposit } from "@/models/Deposit";
import { Profile } from "@/models/Profile";
import { toDepositDTO } from "@/lib/mappers";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatPKR, formatDateTime } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";

export default async function AdminDepositsPage() {
  await connectToDatabase();

  let rows: ReturnType<typeof toDepositDTO>[] = [];
  let loadError: string | null = null;

  try {
    const depositDocs = await Deposit.find().sort({ created_at: -1 }).limit(200).lean();
    rows = depositDocs.map(toDepositDTO);
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Could not load deposits";
  }

  const userIds = [...new Set(rows.map((d) => d.user_id))];
  const profileDocs = userIds.length
    ? await Profile.find({ _id: { $in: userIds } }, "full_name email").lean()
    : [];
  const profileById = new Map(
    profileDocs.map((p) => [p._id.toString(), { full_name: p.full_name, email: p.email }])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Deposits</h1>
        <p className="text-sm text-muted-foreground">
          Full history - most recent {rows.length} shown.
        </p>
      </div>

      {loadError && (
        <Card className="text-sm text-red-600">Could not load deposits: {loadError}</Card>
      )}

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-center">Member</th>
              <th className="px-4 py-3 text-center">Amount</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-center">Submitted</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((d) => {
              const p = profileById.get(d.user_id);
              return (
                <tr key={d.id}>
                  <td className="px-4 py-3 text-center">
                    <p className="font-medium text-foreground">{p?.full_name ?? "Unknown"}</p>
                    <p className="text-xs text-muted-foreground">{p?.email}</p>
                  </td>
                  <td className="px-4 py-3 text-center text-foreground">{formatPKR(d.amount)}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge status={d.status} label={STATUS_LABELS[d.status] ?? d.status} />
                  </td>
                  <td className="px-4 py-3 text-center text-muted-foreground">{formatDateTime(d.created_at)}</td>
                </tr>
              );
            })}
            {rows.length === 0 && !loadError && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  No deposits yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
