import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Card } from "@/components/ui/Card";
import { NetworkTreeView } from "@/components/network/NetworkTreeView";
import { getOwnSubtree } from "@/lib/subtree";
import { buildTree, type MiniProfile } from "@/lib/networkTree";
import type { BinaryTreeNode as BinaryTreeNodeDTO } from "@/types/database.types";

export default async function DashboardNetworkPage() {
  const { userId, profile } = await getSessionProfile();

  // Plain members/SMs see their own full hierarchy right on the combined
  // /dashboard page - this route stays GM-only so the heavier page isn't
  // loaded on every dashboard visit for everyone else.
  //
  // IMPORTANT: a GM only ever sees their OWN team here, never another
  // GM's - each GM runs their own independent chain, so this is scoped to
  // the logged-in GM's own subtree via getOwnSubtree(), the exact same
  // helper the plain-member dashboard uses for itself.
  if (!profile?.is_gm) {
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
            ? "Everyone under you, through every level - your own team only."
            : "No one has been placed in your network yet."}
        </p>
      </div>

      <Card>
        <NetworkTreeView
          roots={treeRoots}
          emptyMessage="No one has been placed in your network yet."
        />
      </Card>
    </div>
  );
}
