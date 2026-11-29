import { connectToDatabase } from "@/lib/mongodb";
import { BinaryTreeNode } from "@/models/BinaryTreeNode";
import { Profile } from "@/models/Profile";
import { toBinaryTreeNodeDTO } from "@/lib/mappers";
import { buildTree, type MiniProfile } from "@/lib/networkTree";
import { NetworkTreeView } from "@/components/network/NetworkTreeView";
import { Card } from "@/components/ui/Card";
import type { BinaryTreeNode as BinaryTreeNodeDTO } from "@/types/database.types";

export default async function AdminNetworkPage() {
  await connectToDatabase();

  let rows: BinaryTreeNodeDTO[] = [];
  let loadError: string | null = null;

  try {
    const nodeDocs = await BinaryTreeNode.find().sort({ depth_level: 1 }).lean();
    rows = nodeDocs.map(toBinaryTreeNodeDTO);
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Could not load the network";
  }

  const profileDocs = await Profile.find({}, "full_name email status role").lean();
  const profileById = new Map<string, MiniProfile>(
    profileDocs.map((p) => [
      p._id.toString(),
      { id: p._id.toString(), full_name: p.full_name, email: p.email, status: p.status, role: p.role },
    ])
  );

  const roots = buildTree(rows, profileById);
  const maxDepth = rows.reduce((max, n) => Math.max(max, n.depth_level), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Hierarchy</h1>
        <p className="text-sm text-muted-foreground">
          The referral hierarchy - who&apos;s placed under whom, left wing vs right wing. Only
          the admin and GMs see the complete tree for their own chain - every other member
          only sees their own direct left/right placements, from their dashboard.
        </p>
      </div>

      {loadError && (
        <Card className="text-sm text-red-600">Could not load the network: {loadError}</Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-sm text-muted-foreground">Members placed</p>
          <p className="text-2xl font-semibold text-foreground">{rows.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted-foreground">Deepest level reached</p>
          <p className="text-2xl font-semibold text-foreground">{maxDepth}</p>
        </Card>
      </div>

      <Card>
        <NetworkTreeView
          roots={roots}
          emptyMessage="No one has been placed in the network yet - the first registration seeds the tree root."
        />
      </Card>
    </div>
  );
}
