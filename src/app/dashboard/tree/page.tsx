import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Card } from "@/components/ui/Card";
import { NetworkTreeDiagram } from "@/components/network/NetworkTreeDiagram";
import { getOwnSubtree } from "@/lib/subtree";
import { buildTree, type MiniProfile } from "@/lib/networkTree";
import type { BinaryTreeNode as BinaryTreeNodeDTO } from "@/types/database.types";

// The Sale Manager's own landing page (see SM_NAV_ITEMS in
// src/lib/smNav.ts and dashboard/layout.tsx) - shows their hierarchy as
// an actual branching tree (NetworkTreeDiagram), not the indented list
// GM's /dashboard/network page still uses, per the client's explicit
// request for a visual "tree" shape here. GM-only and plain-member
// accounts never reach this route - redirected back to their own home
// page.
export default async function DashboardTreePage() {
  const { userId, profile } = await getSessionProfile();

  if (!profile?.is_sm || profile.is_gm) {
    redirect("/dashboard");
  }

  await connectToDatabase();
  const { treeRows, profileById } = userId
    ? await getOwnSubtree(userId)
    : { treeRows: [] as BinaryTreeNodeDTO[], profileById: new Map<string, MiniProfile>() };
  const treeRoots = buildTree(treeRows, profileById);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Your network</h1>
        <p className="text-sm text-muted-foreground">
          {treeRows.length > 1
            ? "Everyone under you, through every level."
            : "No one has been placed in your network yet - add a prepaid member or share your links from the Overview tab."}
        </p>
      </div>

      <Card>
        <NetworkTreeDiagram
          roots={treeRoots}
          emptyMessage="No one has been placed in your network yet."
        />
      </Card>
    </div>
  );
}
