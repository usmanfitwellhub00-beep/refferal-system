import type { BinaryTreeNode as BinaryTreeNodeDTO, Profile as ProfileDTO, WingSide } from "@/types/database.types";

export type MiniProfile = Pick<ProfileDTO, "id" | "full_name" | "email" | "status" | "role">;

export type TreeNode = BinaryTreeNodeDTO & {
  profile?: MiniProfile;
  children: TreeNode[];
};

// Shared by the admin Hierarchy page (the full tree) and a member's own
// dashboard (fed only their own direct-children rows, so this naturally
// returns just those 1-2 nodes as "roots" with empty .children - the
// member's visibility restriction comes from WHAT'S FETCHED, not from any
// extra filtering in here).
export function buildTree(
  nodes: BinaryTreeNodeDTO[],
  profileById: Map<string, MiniProfile>
): TreeNode[] {
  const byUserId = new Map<string, TreeNode>();

  for (const node of nodes) {
    byUserId.set(node.user_id, { ...node, profile: profileById.get(node.user_id), children: [] });
  }

  const roots: TreeNode[] = [];

  for (const node of byUserId.values()) {
    if (node.parent_id && byUserId.has(node.parent_id)) {
      byUserId.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  // Left before right at every level, for a stable, readable layout.
  const order: Record<WingSide, number> = { left: 0, right: 1 };
  function sortChildren(list: TreeNode[]) {
    list.sort((a, b) => (order[a.wing ?? "left"] ?? 0) - (order[b.wing ?? "left"] ?? 0));
    list.forEach((child) => sortChildren(child.children));
  }
  sortChildren(roots);

  return roots;
}
