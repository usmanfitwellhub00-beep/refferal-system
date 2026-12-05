import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { Wallet } from "@/models/Wallet";
import { toProfileDTO, toWalletDTO } from "@/lib/mappers";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { cn, formatDateTime } from "@/lib/utils";
import { ROLE_LABELS, ROLE_BADGE_CLASSES, STATUS_LABELS } from "@/lib/constants";
import { UserDetailsDialog } from "@/components/admin/UserDetailsDialog";
import { SmPromotionActions } from "@/components/admin/SmPromotionActions";
import { EditUserDialog } from "@/components/admin/EditUserDialog";
import { DeleteUserButton } from "@/components/admin/DeleteUserButton";
import { AddPersonDialog } from "@/components/admin/AddPersonDialog";

export default async function AdminUsersPage() {
  const { profile: me } = await getSessionProfile();
  await connectToDatabase();

  let loadError: string | null = null;

  // Independent of each other (walletDocs isn't filtered by
  // profileDocs), so run concurrently instead of as two sequential
  // full-collection round-trips. Same error handling as before: a
  // failure fetching profiles still degrades to an empty list with
  // loadError set, without blocking or aborting the wallet fetch.
  const [profileDocs, walletDocs] = await Promise.all([
    Profile.find()
      .sort({ created_at: -1 })
      .lean()
      .catch((err) => {
        loadError = err instanceof Error ? err.message : "Could not load users";
        return [];
      }),
    Wallet.find().lean(),
  ]);
  const rows: ReturnType<typeof toProfileDTO>[] = profileDocs.map(toProfileDTO);
  const walletByUser = new Map(
    walletDocs.map((w) => [w.user_id.toString(), toWalletDTO(w)])
  );

  const canCreateAdmin = me?.role === "owner";
  // Edit/delete (and now the role-management selects inside EditUserDialog)
  // are hidden for your own row, the owner's row, and (unless you're the
  // owner) any other admin's row.
  const canManage = (row: (typeof rows)[number]) =>
    row.id !== me?.id &&
    row.role !== "owner" &&
    !(row.role === "admin" && me?.role !== "owner");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Users</h1>
          <p className="text-sm text-muted-foreground">
            {rows.length} account{rows.length === 1 ? "" : "s"}. Only one person can hold the
            accountant role at a time - demote the current accountant before promoting someone
            new. Click &quot;View&quot; for a member&apos;s full profile and wallet.
            {me?.role === "owner" && " As owner, you can also promote members to admin."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AddPersonDialog canCreateAdmin={canCreateAdmin} />
        </div>
      </div>

      {loadError && (
        <Card className="text-sm text-red-600">Could not load users: {loadError}</Card>
      )}

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-center">Name</th>
              <th className="px-3 py-2 text-center">Email</th>
              <th className="px-3 py-2 text-center">Role</th>
              <th className="px-3 py-2 text-center">Status</th>
              <th className="px-3 py-2 text-center">Joined</th>
              <th className="px-3 py-2 text-center">Details</th>
              <th className="px-3 py-2 text-end">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="px-3 py-2 text-center font-medium text-foreground">{row.full_name}</td>
                <td className="px-3 py-2 text-center text-muted-foreground">{row.email}</td>
                <td className="px-3 py-2 text-center">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                      ROLE_BADGE_CLASSES[row.role] ?? "bg-muted text-foreground"
                    )}
                  >
                    {ROLE_LABELS[row.role]}
                  </span>
                  {row.is_gm && (
                    <span className="ms-1 inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                      GM
                    </span>
                  )}
                  {row.is_sm && (
                    <span className="ms-1 inline-flex items-center rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-800">
                      SM{row.sm_seats_remaining > 0 ? ` (${row.sm_seats_remaining} left)` : ""}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-center">
                  <Badge status={row.status} label={STATUS_LABELS[row.status] ?? row.status} />
                </td>
                <td className="px-3 py-2 text-center text-muted-foreground">{formatDateTime(row.created_at)}</td>
                <td className="px-3 py-2 text-center">
                  <UserDetailsDialog profile={row} wallet={walletByUser.get(row.id) ?? null} />
                </td>
                <td className="px-3 py-2 text-end">
                  {/* Compact (size="sm") buttons laid out in a wrapping
                      row, not a tall vertical stack - keeps each row to
                      roughly one line even with many accounts in the
                      table. */}
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {canManage(row) && (
                      <EditUserDialog profile={row} canCreateAdmin={canCreateAdmin} compact />
                    )}
                    {canManage(row) && row.sm_promotion_requested && (
                      <SmPromotionActions userId={row.id} compact />
                    )}
                    {canManage(row) && (
                      <DeleteUserButton userId={row.id} fullName={row.full_name} compact />
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && !loadError && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                  No users yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
