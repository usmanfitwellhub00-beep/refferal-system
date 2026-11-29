import { LevelLegCount } from "@/models/LevelLegCount";

// "Step N" is a one-time milestone, distinct from the commission engine's
// "level N" in src/lib/commission.ts: level N pays out per NEW pair that
// completes at that depth, while step N means level N's entire capacity
// (2^(N-1) descendants on EACH wing - the full binary subtree down to that
// depth) is filled out. Steps complete in order 1..16 because a level can
// only be fully populated once every level above it is too - a structural
// fact about binary trees (see the walkthrough in commission.ts), not
// something enforced here. 16 steps because the comp plan is capped at 16
// levels.
export const TOTAL_STEPS = 16;

export interface StepLevel {
  level: number;
  capacityPerWing: number;
  left: number;
  right: number;
  complete: boolean;
}

export interface StepProgress {
  currentStep: number; // 0..16 - the highest step fully, contiguously completed
  levels: StepLevel[];
  isMaxed: boolean;
}

type LevelDoc = { level: number; wing: "left" | "right"; leg_count: number };

export function computeStepProgress(docs: LevelDoc[]): StepProgress {
  const byLevel = new Map<number, { left: number; right: number }>();
  for (const d of docs) {
    const entry = byLevel.get(d.level) ?? { left: 0, right: 0 };
    entry[d.wing] = d.leg_count;
    byLevel.set(d.level, entry);
  }

  const levels: StepLevel[] = [];
  let currentStep = 0;
  let chainIntact = true;

  for (let level = 1; level <= TOTAL_STEPS; level++) {
    const capacityPerWing = 2 ** (level - 1);
    const counts = byLevel.get(level) ?? { left: 0, right: 0 };
    const complete =
      chainIntact && counts.left >= capacityPerWing && counts.right >= capacityPerWing;
    if (complete) currentStep = level;
    else chainIntact = false;
    levels.push({ level, capacityPerWing, left: counts.left, right: counts.right, complete });
  }

  return { currentStep, levels, isMaxed: currentStep === TOTAL_STEPS };
}

export async function getStepProgress(userId: string): Promise<StepProgress> {
  const docs = await LevelLegCount.find({ user_id: userId }).select("level wing leg_count").lean();
  return computeStepProgress(docs as unknown as LevelDoc[]);
}
