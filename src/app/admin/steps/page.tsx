import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { LevelLegCount } from "@/models/LevelLegCount";
import { computeStepProgress, TOTAL_STEPS } from "@/lib/steps";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

// Step N completes once a member's own network, N levels deep, is fully
// filled on BOTH wings (see src/lib/steps.ts) - 16 steps, matching the
// 16-level commission plan in src/lib/commission.ts. This page is purely
// informational: reaching Step 16 is flagged for the admin to review, but
// nothing happens to that member's position automatically.
export default async function AdminStepsPage() {
  await connectToDatabase();

  const [profileDocs, legDocs] = await Promise.all([
    Profile.find({ role: "user" }, "full_name email").lean(),
    LevelLegCount.find().lean(),
  ]);

  const legsByUser = new Map<
    string,
    { level: number; wing: "left" | "right"; leg_count: number }[]
  >();
  for (const d of legDocs) {
    const key = d.user_id.toString();
    const list = legsByUser.get(key) ?? [];
    list.push({ level: d.level, wing: d.wing, leg_count: d.leg_count });
    legsByUser.set(key, list);
  }

  const rows = profileDocs
    .map((p) => {
      const id = p._id.toString();
      const progress = computeStepProgress(legsByUser.get(id) ?? []);
      return { id, full_name: p.full_name, email: p.email, progress };
    })
    .sort((a, b) => b.progress.currentStep - a.progress.currentStep);

  const maxedCount = rows.filter((r) => r.progress.isMaxed).length;
  const inProgressCount = rows.filter((r) => r.progress.currentStep > 0 && !r.progress.isMaxed).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Network Steps</h1>
        <p className="text-sm text-muted-foreground">
          Step N completes once a member&apos;s own network, N levels deep, is fully filled on
          both wings - {TOTAL_STEPS} steps total, matching the {TOTAL_STEPS}-level commission
          plan.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-muted-foreground">Members tracked</p>
          <p className="text-2xl font-semibold text-foreground">{rows.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted-foreground">In progress</p>
          <p className="text-2xl font-semibold text-foreground">{inProgressCount}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted-foreground">Step {TOTAL_STEPS} complete</p>
          <p className="text-2xl font-semibold text-foreground">{maxedCount}</p>
        </Card>
      </div>

      {maxedCount > 0 && (
        <Card className="border-amber-300 bg-amber-50 text-sm text-amber-900">
          {maxedCount} member{maxedCount === 1 ? "" : "s"} reached Step {TOTAL_STEPS} - their
          network is fully built out under the current plan. No automatic action is taken; this
          is just a flag for you to review and decide on.
        </Card>
      )}

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-center">Name</th>
              <th className="px-4 py-3 text-center">Email</th>
              <th className="px-4 py-3 text-center">Step</th>
              <th className="px-4 py-3 text-center">Progress</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3 text-center font-medium text-foreground">{row.full_name}</td>
                <td className="px-4 py-3 text-center text-muted-foreground">{row.email}</td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                      row.progress.isMaxed
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-brand-100 text-brand-700"
                    )}
                  >
                    {row.progress.currentStep} / {TOTAL_STEPS}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-center">
                    <div className="h-2 w-40 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-brand-600"
                        style={{ width: `${(row.progress.currentStep / TOTAL_STEPS) * 100}%` }}
                      />
                    </div>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  No members yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
