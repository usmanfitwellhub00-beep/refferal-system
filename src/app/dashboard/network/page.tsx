import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { BinaryTreeNode } from "@/models/BinaryTreeNode";
import { Profile } from "@/models/Profile";
import { toBinaryTreeNodeDTO } from "@/lib/mappers";
import { Card } from "@/components/ui/Card";
import { NetworkTreeView } from "@/components/network/NetworkTreeView";
import { buildTree, type MiniProfile } from "@/lib/networkTree";

export default async function DashboardNetworkPage() {
  const { profile } = await getSessionProfile();

  // Plain members only ever see their own direct placements, already shown
  // inline on the combined /dashboard page - the complete org-wide tree is
  // GM-only, and heavy enough to warrant its own route rather than loading
  // on every dashboard visit.
  if (!profile?.is_gm) {
    redirect("/dashboard");
  }

  await connectToDatabase();
  const [nodeDocs, profileDocs] = await Promise.all([
    BinaryTreeNode.find().sort({ depth_level: 1 }).lean(),
    Profile.find({}, "full_name email status role").lean(),
  ]);
  const treeRows = nodeDocs.map(toBinaryTreeNodeDTO);
  const profileById = new Map<string, MiniProfile>(
    profileDocs.map((p) => [
      p._id.toString(),
      {
        id: p._id.toString(),
        full_name: p.full_name,
        email: p.email,
        status: p.status,
        role: p.role,
      },
    ])
  );
  const treeRoots = buildTree(treeRows, profileById);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Complete network</h1>
        <p className="text-sm text-muted-foreground">
          Everyone in the tree, not just your own direct placements.
        </p>
      </div>

      <Card>
        <NetworkTreeView
          roots={treeRoots}
          emptyMessage="No one has been placed in the network yet."
        />
      </Card>
    </div>
  );
}
