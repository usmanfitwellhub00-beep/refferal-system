import { redirect } from "next/navigation";
import { requireOnboarding } from "@/lib/auth";
import { Card } from "@/components/ui/Card";
import { logoutUser } from "@/actions/auth";

export default async function OnboardingRejectedPage() {
  const { profile } = await requireOnboarding();

  if (profile.status !== "rejected") {
    redirect("/onboarding/payment");
  }

  return (
    <Card className="text-center">
      <h1 className="mb-2 text-xl font-semibold text-foreground">
        Account verification rejected
      </h1>
      <p className="mb-2 text-sm text-muted-foreground">
        Your payment could not be verified by the Administration. Please contact support for
        help resolving this.
      </p>
      <p dir="rtl" lang="ur" className="urdu-paragraph mb-4 text-sm text-muted-foreground">
        آپ کی ادائیگی کی انتظامیہ کی جانب سے تصدیق نہیں ہو سکی۔ براہ کرم مدد کے لیے سپورٹ سے رابطہ کریں۔
      </p>
      <form action={logoutUser}>
        <button type="submit" className="text-sm font-medium text-foreground underline">
          Sign out
        </button>
      </form>
    </Card>
  );
}
