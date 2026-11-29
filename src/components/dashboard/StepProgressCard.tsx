import { TOTAL_STEPS, type StepProgress } from "@/lib/steps";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

// A step completes once that level's entire capacity (both wings) is
// filled - see src/lib/steps.ts. This renders all 16 as a compact strip:
// filled/solid = done, outlined = the one currently in progress, muted =
// not reached yet.
export function StepProgressCard({ progress }: { progress: StepProgress }) {
  const { currentStep, levels, isMaxed } = progress;
  const inProgress = levels[currentStep]; // undefined once isMaxed (currentStep === 16)

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm text-muted-foreground">Your network steps</p>
          <p className="text-2xl font-semibold text-foreground">
            {currentStep}
            <span className="text-base font-normal text-muted-foreground"> / {TOTAL_STEPS}</span>
          </p>
        </div>
        {isMaxed && (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
            All 16 steps complete
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-8 gap-1.5 sm:grid-cols-[repeat(16,minmax(0,1fr))]">
        {levels.map((lvl) => (
          <div
            key={lvl.level}
            title={`Step ${lvl.level}: left ${lvl.left}/${lvl.capacityPerWing}, right ${lvl.right}/${lvl.capacityPerWing}`}
            className={cn(
              "flex h-7 items-center justify-center rounded text-[10px] font-semibold",
              lvl.complete
                ? "bg-brand-600 text-white"
                : lvl.level === currentStep + 1
                  ? "bg-brand-100 text-brand-700 ring-1 ring-inset ring-brand-400"
                  : "bg-muted text-muted-foreground"
            )}
          >
            {lvl.level}
          </div>
        ))}
      </div>

      {!isMaxed && inProgress && (
        <p className="mt-3 text-xs text-muted-foreground">
          Step {inProgress.level} in progress - left {inProgress.left}/{inProgress.capacityPerWing},
          right {inProgress.right}/{inProgress.capacityPerWing}.
        </p>
      )}
    </Card>
  );
}
