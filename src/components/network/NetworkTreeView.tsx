import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";
import type { TreeNode } from "@/lib/networkTree";

// Same fix as CollapsibleNetworkTree.tsx's MAX_INDENT_DEPTH: each row's
// wrapper nests INSIDE the previous one, so with no cap the indent grows
// unboundedly with depth and eventually squeezes names to nothing on a
// narrow screen (admin's full tree and a GM's "Complete network" page can
// both go many levels deep). Past this depth, rows stop adding their own
// indent and show a "lvl N" badge instead, same as the collapsible view.
const MAX_INDENT_DEPTH = 6;

function TreeRow({ node, depth }: { node: TreeNode; depth: number }) {
  const ownIndent = depth > 0 && depth <= MAX_INDENT_DEPTH;
  const beyondCap = depth > MAX_INDENT_DEPTH;
  return (
    <div className={ownIndent ? "ms-3 border-s border-border ps-2 sm:ms-6 sm:ps-4" : ""}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5">
        {node.wing && (
          <span
            className={cn(
              "rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
              node.wing === "left" ? "bg-blue-100 text-blue-700" : "bg-pink-100 text-pink-700"
            )}
          >
            {node.wing}
          </span>
        )}
        <span className="text-sm font-medium text-foreground">
          {node.profile?.full_name ?? "Unknown member"}
        </span>
        <span className="hidden text-xs text-muted-foreground sm:inline">
          depth {node.depth_level}
        </span>
        {beyondCap && (
          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:hidden">
            lvl {node.depth_level}
          </span>
        )}
        {node.profile && (
          <Badge
            status={node.profile.status}
            label={STATUS_LABELS[node.profile.status] ?? node.profile.status}
          />
        )}
      </div>
      {node.children.map((child) => (
        <TreeRow key={child.id} node={child} depth={depth + 1} />
      ))}
    </div>
  );
}

export function NetworkTreeView({
  roots,
  emptyMessage,
}: {
  roots: TreeNode[];
  emptyMessage: React.ReactNode;
}) {
  if (roots.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="overflow-x-auto">
      {roots.map((root) => (
        <TreeRow key={root.id} node={root} depth={0} />
      ))}
    </div>
  );
}
