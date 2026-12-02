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
            We received your submission on {formatDateTime(latestDeposit.created_at)}. Your
            payment has not yet been verified by the Administration - please wait. Your account
            will be activated as soon as it's confirmed.
          </p>
          <p className="mb-4 text-sm text-muted-foreground">
            Once approved, your login details will be sent to you on WhatsApp, on the number
            you registered with.
          </p>
          <p dir="rtl" lang="ur" className="urdu-paragraph mb-4 text-sm text-muted-foreground">
            ہمیں آپ کی درخواست موصول ہو گئی ہے۔ آپ کی ادائیگی کی ابھی تک انتظامیہ کی جانب سے تصدیق نہیں ہوئی -
            براہ کرم انتظار کریں۔ تصدیق ہوتے ہی آپ کا اکاؤنٹ فعال کر دیا جائے گا۔ منظوری کے بعد آپ کے لاگ ان
            کی تفصیلات اسی واٹس ایپ نمبر پر بھیج دی جائیں گی جو آپ نے رجسٹریشن کے وقت دیا تھا۔
          </p>
          <Badge status="pending" label="Pending verification" />
        </Card>
      </div>
    );
  }

  // GM/SM created directly by an admin, or a plain member/GM (not SM):
  // always pays the exact standard deposit - never a free-form amount
  // (see fixedAmount's comment in ReceiptUploadForm.tsx for why). A GM
  // whose promotion to Sale Manager was just approved sees the capped
  // amount instead (sm_promotion_max_amount - see approveSmPromotionAction
  // in src/actions/admin.ts); an admin-created SM's own first payment
  // stays free-form so they can buy extra seats right away.
  const fixedAmount = !profile.is_sm;
  const maxAmount = profile.sm_promotion_max_amount ?? undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Activate your account</h1>
        <p className="text-sm text-muted-foreground">
          {latestDeposit?.status === "rejected"
            ? "Your last submission was rejected by the Administration. Please submit a new receipt."
            : maxAmount
              ? "Your promotion to Sale Manager was approved. Complete the deposit below to finish activating it."
              : "Complete the one-time deposit below to activate your account."}
        </p>
        {latestDeposit?.status === "rejected" && (
          <p dir="rtl" lang="ur" className="urdu-paragraph mt-1 text-sm text-muted-foreground">
            آپ کی پچھلی درخواست انتظامیہ کی جانب سے مسترد کر دی گئی تھی۔ براہ کرم نئی رسید جمع کروائیں۔
          </p>
        )}
      </div>
      <Card className="space-y-4">
        <ReceiptUploadForm fixedAmount={fixedAmount} maxAmount={maxAmount} />
      </Card>
    </div>
  );
}
