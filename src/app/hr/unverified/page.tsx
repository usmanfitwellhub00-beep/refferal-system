import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { Card } from "@/components/ui/Card";
import { formatDateTime } from "@/lib/utils";

// Members whose deposit was declined (Profile.status === "rejected" - set
// by rejectDepositAction in src/actions/accountant.ts). Read-only roster:
// HR follows up with these people outside the portal, there is nothing to
// action here.
export default async function UnverifiedPersonsPage() {
  await connectToDatabase();

  let rows: Array<{ _id: unknown; full_name: string; cnic?: string; phone?: string; created_at: Date }> = [];
  let loadError: string | null = null;

  try {
    rows = await Profile.find(
      { role: "user", status: "rejected" },
      "full_name cnic phone created_at"
    )
      .sort({ created_at: -1 })
      .lean();
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Could not load this list";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Unverified Persons</h1>
        <p className="text-sm text-muted-foreground">
          Members whose payment was declined by the accountant.
        </p>
      </div>

      {loadError && (
        <Card className="text-sm text-red-600">Could not load this list: {loadError}</Card>
      )}

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-center">Person name</th>
              <th className="px-4 py-3 text-center">CNIC</th>
              <th className="px-4 py-3 text-center">Phone</th>
              <th className="px-4 py-3 text-center">Registered</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((p) => (
              <tr key={String(p._id)}>
                <td className="px-4 py-3 text-center font-medium text-foreground">{p.full_name}</td>
                <td className="px-4 py-3 text-center text-muted-foreground">{p.cnic ?? "-"}</td>
                <td className="px-4 py-3 text-center text-muted-foreground">{p.phone ?? "-"}</td>
                <td className="px-4 py-3 text-center text-muted-foreground">{formatDateTime(p.created_at.toISOString())}</td>
              </tr>
            ))}
            {rows.length === 0 && !loadError && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  No declined payments right now.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
