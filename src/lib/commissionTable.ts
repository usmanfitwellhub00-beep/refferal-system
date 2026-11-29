// Source-of-truth commission reference table - one row per level (1-16),
// mirroring commissionAmountForLevel() in src/lib/commission.ts exactly.
//
// This is the amount paid to an ancestor when ONE new member's placement
// completes a pair at that level - the engine pays this per completion
// event, triggered by a single new member's arrival, not per "two people"
// or per wing capacity. There is no separate per-pair-vs-per-person
// split to apply: one new member completing a pair at level N IS that
// level's one payment, in full.
//
// `cumulativeTotal` is the running sum through level N - a worst-case
// ceiling, not a typical outcome: the most a SINGLE new member's
// placement could ever trigger in one event, if it happened to complete
// a pair at every level up to N simultaneously. That can genuinely
// happen for one placement - processPairCommissions() walks all the way
// up the tree in one transaction, paying at every level whose pair
// completes, not just the first.
//
// This mirrors commissionAmountForLevel() 1:1 on purpose - it is a
// human-readable manual cross-check, not a second source of truth. If
// the client ever changes a per-level amount, change
// commissionAmountForLevel() first and mirror the change here.
export interface CommissionLevelRow {
  level: number;
  amount: number;
  cumulativeTotal: number;
}

export const TOTAL_COMMISSION_LEVELS = 16;

function amountForLevel(level: number): number {
  if (level === 1) return 500;
  if (level >= 2 && level <= 16) return 75 - 5 * (level - 2);
  return 0;
}

export const COMMISSION_TABLE: CommissionLevelRow[] = (() => {
  const rows: CommissionLevelRow[] = [];
  let cumulative = 0;
  for (let level = 1; level <= TOTAL_COMMISSION_LEVELS; level++) {
    const amount = amountForLevel(level);
    cumulative += amount;
    rows.push({ level, amount, cumulativeTotal: cumulative });
  }
  return rows;
})();

export function commissionForLevel(level: number): CommissionLevelRow | null {
  return COMMISSION_TABLE.find((r) => r.level === level) ?? null;
}
