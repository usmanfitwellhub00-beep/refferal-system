import { redirect } from "next/navigation";
import { connectToDatabase } from "@/lib/mongodb";
import { Deposit } from "@/models/Deposit";
import { toDepositDTO } from "@/lib/mappers";
import { requireOnboarding } from "@/lib/auth";
import { ReceiptUploadForm } from "@/components/onboarding/ReceiptUploadForm";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/utils";

export default async function OnboardingPaymentPage() {
  const { userId, profile } = await requireOnboarding();

  if (profile.status === "rejected") {
    redirect("/onboarding/rejected");
  }

  await connectToDatabase();
  const latestDoc = await Deposit.findOne({ user_id: userId })
    .sort({ created_at: -1 })
    .lean();
  const latestDeposit = latestDoc ? toDepositDTO(latestDoc) : null;

  if (latestDeposit && latestDeposit.status === "pending") {
    return (
      <div>
        <Card className="text-center">
          <h1 className="mb-2 text-xl font-semibold text-foreground">
            Payment under review
          </h1>
          <p className="mb-2 text-sm text-muted-foreground">
            We received your submission on {formatDateTime(latestDeposit.created_at)}. It is
            being reviewed and your account will be activated soon.
          </p>
          <p className="mb-4 text-sm text-muted-foreground">
            Once approved, your login details will be sent to you on WhatsApp, on the number
            you registered with.
          </p>
          <p dir="rtl" lang="ur" className="mb-4 text-sm text-muted-foreground">
            ہمیں آپ کی درخواست موصول ہو گئی ہے۔ اس کا جائزہ لیا جا رہا ہے اور جلد ہی آپ کا اکاؤنٹ فعال کر دیا
            جائے گا۔ منظوری کے بعد آپ کے لاگ ان کی تفصیلات اسی واٹس ایپ نمبر پر بھیج دی جائیں گی جو آپ نے
            رجسٹریشن کے وقت دیا تھا۔
          </p>
          <Badge status="pending" label="Pending verification" />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Activate your account</h1>
        <p className="text-sm text-muted-foreground">
          {latestDeposit?.status === "rejected"
            ? "Your last submission was rejected. Please submit a new receipt."
            : "Complete the one-time deposit below to activate your account."}
        </p>
      </div>
      <Card className="space-y-4">
        <ReceiptUploadForm />
      </Card>
    </div>
  );
}
