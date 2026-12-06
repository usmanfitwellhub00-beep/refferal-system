"use client";

// NOTE: only a TYPE import from "@/lib/steps" below (TOTAL_STEPS is
// re-declared locally) - that module also imports the LevelLegCount
// Mongoose model at runtime, which must never reach this client bundle.
import type { StepProgress } from "@/lib/steps";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/LocaleProvider";

const TOTAL_STEPS = 16;

// A step completes once that level's entire capacity (both wings) is
// filled - see src/lib/steps.ts. This renders all 16 as a compact strip:
// filled/solid = done, outlined = the one currently in progress, muted =
// not reached yet.
export function StepProgressCard({ progress }: { progress: StepProgress }) {
  const { t } = useLocale();
  const { currentStep, levels, isMaxed } = progress;
  const inProgress = levels[currentStep]; // undefined once isMaxed (currentStep === 16)

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm text-muted-foreground">{t("steps.yourNetworkSteps")}</p>
          <p className="text-2xl font-semibold text-foreground">
            {currentStep}
            <span className="text-base font-normal text-muted-foreground"> / {TOTAL_STEPS}</span>
          </p>
        </div>
        {isMaxed && (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
            {t("steps.allStepsComplete")}
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-8 gap-1.5 sm:grid-cols-[repeat(16,minmax(0,1fr))]">
        {levels.map((lvl) => (
          <div
            key={lvl.level}
            title={`${t("steps.step")} ${lvl.level}: ${t("steps.left")} ${lvl.left}/${lvl.capacityPerWing}, ${t("steps.right")} ${lvl.right}/${lvl.capacityPerWing}`}
            className={cn(
              "flex h-7 items-center justify-center rounded text-[10px] font-semibold",
              lvl.complete
                ? "bg-brand-600 text-white"
                : lvl.level === currentStep + 1
                  ? "bg-brand-100 text-brand-700 ring-1 ring-inset ring-brand-400 dark:bg-brand-950/50 dark:text-brand-300 dark:ring-brand-700"
                  : "bg-muted text-muted-foreground"
            )}
          >
            {lvl.level}
          </div>
        ))}
      </div>

      {!isMaxed && inProgress && (
        <p className="mt-3 text-xs text-muted-foreground">
          {t("steps.step")} {inProgress.level} {t("steps.inProgress")} - {t("steps.left")}{" "}
          {inProgress.left}/{inProgress.capacityPerWing}, {t("steps.right")}{" "}
          {inProgress.right}/{inProgress.capacityPerWing}.
        </p>
      )}
    </Card>
  );
}
