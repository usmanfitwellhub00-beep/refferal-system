import { requireProfileCompletion } from "@/lib/auth";
import { Card } from "@/components/ui/Card";
import { ProfileCompletionForm } from "@/components/onboarding/ProfileCompletionForm";

export default async function ProfileCompletionPage() {
  const { profile } = await requireProfileCompletion();

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-semibold text-foreground">Complete your profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your payment is verified - just a few more details before your dashboard is ready.
        </p>
      </div>
      <Card>
        <ProfileCompletionForm phone={profile.phone ?? ""} />
      </Card>
    </div>
  );
}
