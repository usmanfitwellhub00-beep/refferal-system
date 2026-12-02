// Structural ceiling for how many prepaid seats a Sale Manager can ever
// hold, tied to the same 16-level cap the commission engine already uses
// (src/lib/commission.ts walks at most 16 ancestors - level 17+ pays
// nothing). Framed exactly as the client described it: "on the 10th step
// of the GM that person got added... system checks how many steps/members
// are required to complete the 16th full step of that GM" - i.e. measured
// from the GM's own root (depth_level 0 for every GM - each one seeds an
// independent chain, see admin.ts), not from the Sale Manager themselves.
//
// This is a worst-case structural bound, not a prediction of how they'll
// actually place people: a complete binary tree spanning every remaining
// level (depthLevel+1 through 16) is the most any arrangement could ever
// hold without some placement landing past level 16 - so it's the
// one number that's safe regardless of which open wing they pick each
// time (see addPrepaidMemberAction in src/actions/salesManager.ts, where
// wing choice is manual, not automatic).
export const MAX_COMMISSION_LEVEL = 16;

// 2^1 + 2^2 + ... + 2^k = 2^(k+1) - 2
export function maxLifetimeSmSeats(depthLevel: number): number {
  const levelsRemaining = MAX_COMMISSION_LEVEL - depthLevel;
  if (levelsRemaining <= 0) return 0;
  return Math.pow(2, levelsRemaining + 1) - 2;
}

// The "amount" framing the client used directly: floor(amount/1000) - 1 =
// seats, so amount = (seats + 1) * 1000 - the same formula
// addPrepaidMemberAction/approveDepositAction already use, just inverted.
export function maxLifetimeSmAmount(depthLevel: number): number {
  return (maxLifetimeSmSeats(depthLevel) + 1) * 1000;
}
