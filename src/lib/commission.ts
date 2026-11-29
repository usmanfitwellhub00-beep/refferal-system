import type mongoose from "mongoose";
import { BinaryTreeNode } from "@/models/BinaryTreeNode";
import { LevelLegCount } from "@/models/LevelLegCount";
import { CommissionLog } from "@/models/CommissionLog";
import { Wallet } from "@/models/Wallet";
import type { WingSide } from "@/types/database.types";

// Mirrors commission_amount_for_level() from
// supabase/migrations/0003_commission_engine.sql exactly: level 1 (direct
// pair) pays 500 flat; levels 2-16 start at 75 and step down by 5; level 17+
// pays nothing (also enforced structurally below, since the walk never goes
// past 16 levels up).
export function commissionAmountForLevel(level: number): number {
  if (level === 1) return 500;
  if (level >= 2 && level <= 16) return 75 - 5 * (level - 2);
  return 0;
}

// Mirrors process_pair_commissions(), the AFTER INSERT trigger on
// binary_tree in 0003. Must be called inside the SAME transaction that just
// created the new BinaryTreeNode (see src/lib/registration.ts) - it only
// ever runs once, right after a placement, exactly like the Postgres
// trigger.
//
// Walks up to 16 ancestors from the newly placed user. At each
// ancestor/level, bumps that ancestor's running left/right leg count on
// whichever side the new node fell under, and pays the instant
// least(left, right) increases - since counts only grow and one side
// changes by exactly 1 per call, least(...) can increase by at most 1, so
// this never double-pays.
//
// The side a new node counts against for a given ancestor is NOT the new
// node's own wing - it's whichever of the ancestor's two children the walk
// passed through to reach it. Concretely: distance 1 from the new node's
// parent uses the new node's own wing; every step after that uses the
// previous ancestor's own wing (the branch it hangs off of, from its
// parent's point of view).
export async function processPairCommissions(
  newNodeUserId: mongoose.Types.ObjectId,
  parentId: mongoose.Types.ObjectId | null,
  wing: WingSide | null,
  session: mongoose.ClientSession
): Promise<void> {
  if (!parentId || !wing) return; // tree root - no ancestors, nothing to pay

  let ancestorId: mongoose.Types.ObjectId | null = parentId;
  let side: WingSide = wing;
  let level = 0;

  while (ancestorId && level < 16) {
    level += 1;

    // Make sure both wing rows exist for (ancestor, level) before reading
    // them, same as the SQL's upsert-both-then-read-both.
    await LevelLegCount.updateOne(
      { user_id: ancestorId, level, wing: "left" },
      { $setOnInsert: { user_id: ancestorId, level, wing: "left", leg_count: 0 } },
      { upsert: true, session }
    );
    await LevelLegCount.updateOne(
      { user_id: ancestorId, level, wing: "right" },
      { $setOnInsert: { user_id: ancestorId, level, wing: "right", leg_count: 0 } },
      { upsert: true, session }
    );

    const otherWing: WingSide = side === "left" ? "right" : "left";

    const thisSideDoc = await LevelLegCount.findOne(
      { user_id: ancestorId, level, wing: side },
      null,
      { session }
    );
    const otherSideDoc = await LevelLegCount.findOne(
      { user_id: ancestorId, level, wing: otherWing },
      null,
      { session }
    );

    const before = thisSideDoc?.leg_count ?? 0;
    const other = otherSideDoc?.leg_count ?? 0;
    const after = before + 1;

    await LevelLegCount.updateOne(
      { user_id: ancestorId, level, wing: side },
      { $set: { leg_count: after } },
      { session }
    );

    if (Math.min(before, other) < Math.min(after, other)) {
      // a new pair just completed at (ancestorId, level)
      const amount = commissionAmountForLevel(level);
      if (amount > 0) {
        await CommissionLog.create(
          [
            {
              beneficiary_id: ancestorId,
              source_user_id: newNodeUserId,
              source_pair_level: level,
              amount,
            },
          ],
          { session, ordered: true }
        );

        await Wallet.updateOne(
          { user_id: ancestorId },
          {
            $inc: { main_balance: amount, total_earned: amount },
            $setOnInsert: { user_id: ancestorId, withdrawable_balance: 0 },
          },
          { upsert: true, session }
        );
      }
    }

    // Move up: this ancestor's own wing (its side under ITS parent) is the
    // side the next ancestor up should count the new node against.
    const ancestorNode = (await BinaryTreeNode.findOne(
      { user_id: ancestorId },
      null,
      { session }
    )) as { wing?: string | null; parent_id?: mongoose.Types.ObjectId | null } | null;
    if (!ancestorNode) break;
    side = (ancestorNode.wing as WingSide) ?? side;
    ancestorId = ancestorNode.parent_id ?? null;
  }
}
