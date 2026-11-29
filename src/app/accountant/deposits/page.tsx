import { connectToDatabase } from "@/lib/mongodb";
import { Deposit } from "@/models/Deposit";
import { Profile } from "@/models/Profile";
import { toDepositDTO, toProfileDTO } from "@/lib/mappers";
import { Card } from "@/components/ui/Card";
import { DepositRowActions } from "@/components/accountant/DepositRowActions";
import { Tr } from "@/components/i18n/Tr";
import { formatPKR, formatDateTime } from "@/lib/utils";
import { PAYMENT_ACCOUNTS } from "@/lib/constants";

export default async function AccountantDepositsPage() {
  await connectToDatabase();

  let rows: ReturnType<typeof toDepositDTO>[] = [];
  let loadError: string | null = null;

  try {
    const depositDocs = await Deposit.find({ status: "pending" })
      .sort({ created_at: 1 })
      .lean();
    rows = depositDocs.map(toDepositDTO);
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Could not load deposits";
  }

  const userIds = [...new Set(rows.map((deposit) => deposit.user_id))];

  const profileDocs = userIds.length
    ? await Profile.find({ _id: { $in: userIds } }).lean()
    : [];
  const profileById = new Map(
    profileDocs.map((p) => [p._id.toString(), toProfileDTO(p)])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">
          <Tr k="deposits.verificationTitle" />
        </h1>
        <p className="text-sm text-muted-foreground">
          {rows.length} <Tr k="deposits.pendingSuffix" />
        </p>
      </div>

      {loadError && (
        <Card className="text-sm text-red-600">
          <Tr k="deposits.loadError" /> {loadError}
        </Card>
      )}

      {!loadError && rows.length === 0 && (
        <Card className="text-sm text-muted-foreground">
          <Tr k="deposits.nothingPending" />
        </Card>
      )}

      <div className="space-y-4">
        {rows.map((deposit) => {
          const profile = profileById.get(deposit.user_id);

          return (
            <Card key={deposit.id} className="flex flex-col gap-4 sm:flex-row sm:justify-between">
              <div className="space-y-1 text-sm">
                <p className="text-base font-semibold text-foreground">
                  {profile?.full_name ?? <Tr k="deposits.unknownUser" />}
                </p>
                <p className="text-muted-foreground">
                  <Tr k="deposits.cnic" /> {profile?.cnic}
                </p>
                <p className="text-muted-foreground">
                  <Tr k="deposits.phone" /> {profile?.phone}
                </p>
                <p className="text-muted-foreground">
                  <Tr k="deposits.email" /> {profile?.email}
                </p>
                <p className="text-muted-foreground">
                  <Tr k="deposits.sentVia" />{" "}
                  {profile?.payment_method ? PAYMENT_ACCOUNTS[profile.payment_method].label : "-"}{" "}
                  <Tr k="deposits.from" /> {profile?.account_title} ({profile?.account_number})
                </p>
                {deposit.trx_id && (
                  <p className="text-muted-foreground">
                    <Tr k="deposits.trxId" /> {deposit.trx_id}
                  </p>
                )}
                <p className="text-muted-foreground">
                  <Tr k="deposits.amount" /> {formatPKR(deposit.amount)}
                </p>
                <p className="text-muted-foreground">
                  <Tr k="deposits.submitted" /> {formatDateTime(deposit.created_at)}
                </p>
                {deposit.receipt_proof_url ? (
                  <a
                    href={deposit.receipt_proof_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block font-medium text-foreground underline"
                  >
                    <Tr k="deposits.viewReceipt" />
                  </a>
                ) : (
                  <p className="text-muted-foreground">
                    <Tr k="deposits.receiptUnavailable" />
                  </p>
                )}
              </div>

              <div className="flex items-start">
                <DepositRowActions depositId={deposit.id} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
