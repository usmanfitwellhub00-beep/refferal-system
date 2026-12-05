import mongoose from "mongoose";
import { BinaryTreeNode } from "@/models/BinaryTreeNode";
import { Profile } from "@/models/Profile";
import { toBinaryTreeNodeDTO } from "@/lib/mappers";
import type { BinaryTreeNode as BinaryTreeNodeDTO } from "@/types/database.types";
import type { MiniProfile } from "@/lib/networkTree";

// Returns every node in `rootUserId`'s own downline, at any depth, plus
// their own node - so the caller can render a tree with that person at the
// top and everyone they've ever placed (directly or through others)
// beneath them. $graphLookup walks the parent_id chain server-side in one
// query, so this costs the same whether the team is 2 people or 200.
//
// Used by BOTH a plain member/SM's own dashboard and a GM's "Complete
// network" page - every role now only ever sees their OWN team. A GM
// never sees another GM's tree; this is what makes that true.
export async function getOwnSubtree(rootUserId: string): Promise<{
  treeRows: BinaryTreeNodeDTO[];
  profileById: Map<string, MiniProfile>;
}> {
  const myNode = await BinaryTreeNode.findOne({ user_id: rootUserId }).lean();
  if (!myNode) {
    return { treeRows: [], profileById: new Map() };
  }

  const [subtreeResult] = await BinaryTreeNode.aggregate([
    { $match: { user_id: new mongoose.Types.ObjectId(rootUserId) } },
    {
      $graphLookup: {
        from: "binary_tree",
        startWith: "$user_id",
        connectFromField: "user_id",
        connectToField: "parent_id",
        as: "descendants",
      },
    },
  ]);
  const descendantDocs: Record<string, unknown>[] = subtreeResult?.descendants ?? [];
  const treeRows = [myNode, ...descendantDocs].map((doc) => toBinaryTreeNodeDTO(doc));

  const allUserIds = treeRows.map((n) => n.user_id);
  const profileDocs = allUserIds.length
    ? await Profile.find({ _id: { $in: allUserIds } }, "full_name email status role").lean()
    : [];
  const profileById = new Map<string, MiniProfile>(
    profileDocs.map((p) => [
      p._id.toString(),
      {
        id: p._id.toString(),
        full_name: p._id.toString() === rootUserId ? `${p.full_name} (you)` : p.full_name,
        email: p.email,
        status: p.status,
        role: p.role,
      },
    ])
  );

  return { treeRows, profileById };
}

// Returns ONLY `rootUserId`'s own node plus their immediate left/right
// children (one level deep) - never grandchildren, never upline. This is
// what a plain member's own dashboard uses: per the client's original
// requirement, a regular member can only ever see the next person placed
// directly under them on each wing - not anyone further down that
// person's own team, and not anyone above themselves either. A GM's
// "Complete network" page and an SM's own /dashboard/tree still use
// getOwnSubtree above - that broader, full-team visibility is intentional
// for those two roles and is unchanged by this function.
//
// Deliberately its own query (not getOwnSubtree with a depth filter
// bolted on) so the two visibility rules stay obviously separate in code,
// not one shared knob that's easy to loosen by mistake later.
export async function getDirectChildren(rootUserId: string): Promise<{
  treeRows: BinaryTreeNodeDTO[];
  profileById: Map<string, MiniProfile>;
}> {
  const [myNode, childDocs] = await Promise.all([
    BinaryTreeNode.findOne({ user_id: rootUserId }).lean(),
    BinaryTreeNode.find({ parent_id: rootUserId }).lean(),
  ]);
  if (!myNode) {
    return { treeRows: [], profileById: new Map() };
  }

  const treeRows = [myNode, ...childDocs].map((doc) => toBinaryTreeNodeDTO(doc));

  const allUserIds = treeRows.map((n) => n.user_id);
  const profileDocs = allUserIds.length
    ? await Profile.find({ _id: { $in: allUserIds } }, "full_name email status role").lean()
    : [];
  const profileById = new Map<string, MiniProfile>(
    profileDocs.map((p) => [
      p._id.toString(),
      {
        id: p._id.toString(),
        full_name: p._id.toString() === rootUserId ? `${p.full_name} (you)` : p.full_name,
        email: p.email,
        status: p.status,
        role: p.role,
      },
    ])
  );

  return { treeRows, profileById };
}
