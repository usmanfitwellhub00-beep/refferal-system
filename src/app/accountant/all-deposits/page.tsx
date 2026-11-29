import { connectToDatabase } from "@/lib/mongodb";
import { Deposit } from "@/models/Deposit";
import { Profile } from "@/models/Profile";
import { toDepositDTO } from "@/lib/mappers";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DepositRowActions } from "@/components/accountant/DepositRowActions";
import { formatDateTime } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";

// Every deposit, any status - the pending-only queue the accountant
// actually works from day to day is "Incoming Deposits"
// (src/app/accountant/deposits/page.tsx, unchanged); this is the fuller
// record/audit view, with the account details captured at upload time
// (account_title/account_number live on the Profile, not the Deposit -
// see submitDeposit in src/actions/deposits.ts) alongside each deposit's
// own trx_id/receipt/status. Approve/Reject only make sense, and only
// show, while a row is still pending.
export default async function AccountantAllDepositsPage() {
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
    ? await Profile.find(
        { _id: { $in: userIds } },
        "full_name account_title account_number"
      ).lean()
    : [];
  const profileById = new Map(
    profileDocs.map((p) => [
      p._id.toString(),
      {
        full_name: p.full_name as string,
        account_title: (p.account_title as string | undefined) ?? null,
        account_number: (p.account_number as string | undefined) ?? null,
      },
    ])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Deposits</h1>
        <p className="text-sm text-muted-foreground">
          Every deposit ever submitted, any status - most recent {rows.length} shown.
        </p>
      </div>

      {loadError && (
        <Card className="text-sm text-red-600">Could not load deposits: {loadError}</Card>
      )}

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-center">Person name</th>
              <th className="px-4 py-3 text-center">Account holder name</th>
              <th className="px-4 py-3 text-center">Account number</th>
              <th className="px-4 py-3 text-center">Till ID / Ref ID</th>
              <th className="px-4 py-3 text-center">Payment proof</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-end">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((d) => {
              const p = profileById.get(d.user_id);
              return (
                <tr key={d.id}>
                  <td className="px-4 py-3 text-center font-medium text-foreground">
                    {p?.full_name ?? "Unknown"}
                  </td>
                  <td className="px-4 py-3 text-center text-muted-foreground">{p?.account_title ?? "-"}</td>
                  <td className="px-4 py-3 text-center text-muted-foreground">{p?.account_number ?? "-"}</td>
                  <td className="px-4 py-3 text-center text-muted-foreground">{d.trx_id ?? "-"}</td>
                  <td className="px-4 py-3 text-center">
                    {d.receipt_proof_url ? (
                      <a
                        href={d.receipt_proof_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-foreground underline"
                      >
                        View receipt
                      </a>
                    ) : (
                      <span className="text-muted-foreground">Unavailable</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge status={d.status} label={STATUS_LABELS[d.status] ?? d.status} />
                  </td>
                  <td className="px-4 py-3 text-end">
                    {d.status === "pending" ? (
                      <DepositRowActions depositId={d.id} />
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(d.created_at)}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && !loadError && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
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
