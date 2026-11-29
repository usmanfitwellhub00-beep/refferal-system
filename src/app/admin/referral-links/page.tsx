import { connectToDatabase } from "@/lib/mongodb";
import { ReferralLink } from "@/models/ReferralLink";
import { Profile } from "@/models/Profile";
import { Card } from "@/components/ui/Card";
import { formatDateTime } from "@/lib/utils";
import { DeleteReferralLinkButton } from "@/components/admin/DeleteReferralLinkButton";

// Every referral link is created with a 1-use-per-wing cap and no
// time-based expiry any more - it just stays valid until someone
// registers with it (see src/lib/referralLinks.ts + approveDepositAction /
// createRootMemberAction). Some older links were made back when an unused
// link auto-expired after 5 hours (which broke real-world sharing); if any
// of those timed out before being used, this page is where the admin
// reviews them and chooses to permanently remove them (never automatic -
// see deleteExpiredReferralLinkAction).
export default async function ReferralLinksPage() {
  await connectToDatabase();

  const links = await ReferralLink.find().sort({ created_at: -1 }).lean();
  const ownerIds = Array.from(new Set(links.map((l) => l.owner_id.toString())));
  const owners = await Profile.find({ _id: { $in: ownerIds } })
    .select("full_name email")
    .lean();
  const ownerById = new Map(
    owners.map((o) => [o._id.toString(), { name: o.full_name, email: o.email }])
  );

  const now = Date.now();
  const rows = links.map((link) => {
    const isUsed = link.uses_count >= 1 && !isStaleUnused(link, now);
    const isStale = isStaleUnused(link, now);
    const isLive = !isUsed && !isStale;
    return { link, isUsed, isStale, isLive };
  });

  function isStaleUnused(
    link: { uses_count: number; is_expired: boolean; expires_at?: Date | null },
    nowMs: number
  ) {
    const timedOut = Boolean(link.expires_at && new Date(link.expires_at).getTime() < nowMs);
    return link.uses_count === 0 && (link.is_expired || timedOut);
  }

  const liveCount = rows.filter((r) => r.isLive).length;
  const staleCount = rows.filter((r) => r.isStale).length;
  const usedCount = rows.filter((r) => r.isUsed).length;

  const staleRows = rows.filter((r) => r.isStale);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Referral Links</h1>
        <p className="text-sm text-muted-foreground">
          Each link allows exactly one registration and stays active until it&apos;s
          used - links no longer expire on their own. A few older links made before this
          change can still show up here if they timed out unused; remove them below if you
          do not need them - nothing is deleted automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Still active</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{liveCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">Unused - no expiry any more</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Expired, unused</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{staleCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">Pending your approval to delete</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Used</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{usedCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">Already consumed by a registration</p>
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-center">Owner</th>
              <th className="px-4 py-3 text-center">Wing</th>
              <th className="px-4 py-3 text-center">Created</th>
              <th className="px-4 py-3 text-center">Expired</th>
              <th className="px-4 py-3 text-end">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {staleRows.map(({ link }) => {
              const owner = ownerById.get(link.owner_id.toString());
              return (
                <tr key={link._id.toString()}>
                  <td className="px-4 py-3 text-center">
                    <p className="font-medium text-foreground">{owner?.name ?? "Unknown"}</p>
                    <p className="text-xs text-muted-foreground">{owner?.email ?? "-"}</p>
                  </td>
                  <td className="px-4 py-3 text-center capitalize text-muted-foreground">{link.wing}</td>
                  <td className="px-4 py-3 text-center text-muted-foreground">
                    {formatDateTime(new Date(link.created_at).toISOString())}
                  </td>
                  <td className="px-4 py-3 text-center text-muted-foreground">
                    {link.expires_at
                      ? formatDateTime(new Date(link.expires_at).toISOString())
                      : "-"}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <DeleteReferralLinkButton linkId={link._id.toString()} />
                  </td>
                </tr>
              );
            })}
            {staleRows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                  No expired, unused links right now.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
