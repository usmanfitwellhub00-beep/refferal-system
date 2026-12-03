import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { ReferralLink } from "@/models/ReferralLink";
import { Card } from "@/components/ui/Card";
import { buildReferralUrl } from "@/lib/constants";
import { isLinkTimedOut, isUsedLinkOrphaned } from "@/lib/referralLinks";
import { ReferralLinkCard } from "@/components/dashboard/ReferralLinkCard";
import { Link2Off } from "lucide-react";

export default async function DashboardLinksPage() {
  const { userId, profile } = await getSessionProfile();

  // Plain members already see their links inline on the combined
  // /dashboard page - this standalone tab exists for the GM and, now,
  // the Sale Manager too (see SM_NAV_ITEMS in src/lib/smNav.ts).
  if (!profile?.is_gm && !profile?.is_sm) {
    redirect("/dashboard");
  }

  await connectToDatabase();
  const links = await ReferralLink.find({ owner_id: userId }).lean();
  const leftLink = links.find((l) => l.wing === "left") ?? null;
  const rightLink = links.find((l) => l.wing === "right") ?? null;
  const [leftOrphaned, rightOrphaned] = await Promise.all([
    leftLink ? isUsedLinkOrphaned(userId!, "left", leftLink) : Promise.resolve(false),
    rightLink ? isUsedLinkOrphaned(userId!, "right", rightLink) : Promise.resolve(false),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Referral Links</h1>
        <p className="text-sm text-muted-foreground">
          Share your left and right wing links to grow your team.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {leftLink ? (
          <ReferralLinkCard
            wing="left"
            url={buildReferralUrl(userId!, "left")}
            usesCount={leftLink.uses_count}
            isUsed={leftLink.is_expired}
            isTimedOut={isLinkTimedOut(leftLink)}
            canRegenerate={isLinkTimedOut(leftLink) || leftOrphaned}
          />
        ) : (
          <Card className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Link2Off size={18} />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Left wing link</p>
              <p className="mt-1 text-sm text-muted-foreground">Not generated yet.</p>
            </div>
          </Card>
        )}
        {rightLink ? (
          <ReferralLinkCard
            wing="right"
            url={buildReferralUrl(userId!, "right")}
            usesCount={rightLink.uses_count}
            isUsed={rightLink.is_expired}
            isTimedOut={isLinkTimedOut(rightLink)}
            canRegenerate={isLinkTimedOut(rightLink) || rightOrphaned}
          />
        ) : (
          <Card className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Link2Off size={18} />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Right wing link</p>
              <p className="mt-1 text-sm text-muted-foreground">Not generated yet.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
