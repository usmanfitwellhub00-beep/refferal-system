"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";
import type { TreeNode } from "@/lib/networkTree";

// Phone/small-screen view of the SM's hierarchy (see TreeFullscreenPanel,
// which renders this below `sm` and the full branching NetworkTreeDiagram
// at `sm` and up). Each node still gets its own expand/collapse toggle
// (the client asked for a toggle "on each step/level"), but the
// indentation is capped after MAX_INDENT_DEPTH levels instead of growing
// forever - on a long single-child chain (exactly what the demo data and
// a real downline both produce) uncapped indent was pushing rows further
// and further off the right edge of a phone screen until the member's
// name had no room left and effectively disappeared. Past the cap every
// deeper row sits at the same indent and falls back to a plain "lvl N"
// tag (matching the desktop diagram's own label) to show depth instead.
const MAX_INDENT_DEPTH = 4;
const INDENT_PX = 14;

function initials(name: string) {
  return name.replace(/\s*\(you\)\s*$/i, "").trim().charAt(0).toUpperCase() || "?";
}

function countDescendants(node: TreeNode): number {
  return node.children.reduce((sum, child) => sum + 1 + countDescendants(child), 0);
}

// Collects every node id at depth <= maxDepth (relative to the roots
// passed in), used to build the "expanded by default" set.
function collectIdsUpToDepth(nodes: TreeNode[], maxDepth: number, depth: number, out: Set<string>) {
  for (const node of nodes) {
    if (depth > maxDepth) continue;
    out.add(node.id);
    collectIdsUpToDepth(node.children, maxDepth, depth + 1, out);
  }
}

function collectAllIds(nodes: TreeNode[], out: Set<string>) {
  for (const node of nodes) {
    out.add(node.id);
    collectAllIds(node.children, out);
  }
}

function TreeRow({
  node,
  depth,
  expandedIds,
  onToggle,
}: {
  node: TreeNode;
  depth: number;
  expandedIds: Set<string>;
  onToggle: (id: string) => void;
}) {
  const name = node.profile?.full_name ?? "Unknown member";
  const hasChildren = node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  // This row's OWN marginal indent - zero once past the cap, so the
  // *cumulative* visual indent (each ancestor's own contribution, added
  // up through normal DOM nesting) stops growing there too, instead of
  // compounding forever.
  const ownIndent = depth > 0 && depth <= MAX_INDENT_DEPTH ? INDENT_PX : 0;
  const beyondCap = depth > MAX_INDENT_DEPTH;

  const row = (
    <div className="flex items-center gap-2 py-2">
      {hasChildren ? (
        <button
          type="button"
          onClick={() => onToggle(node.id)}
          aria-label={isExpanded ? "Collapse" : "Expand"}
          aria-expanded={isExpanded}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted active:bg-muted"
        >
          {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>
      ) : (
        <span className="h-6 w-6 shrink-0" />
      )}

      <div
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
          depth === 0
            ? "bg-brand-600 text-white"
            : node.wing === "right"
              ? "bg-pink-100 text-pink-700"
              : "bg-blue-100 text-blue-700"
        )}
      >
        {initials(name)}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-sm font-medium text-foreground">{name}</span>
          {node.wing && (
            <span
              className={cn(
                "rounded px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide",
                node.wing === "left" ? "bg-blue-100 text-blue-700" : "bg-pink-100 text-pink-700"
              )}
            >
              {node.wing === "left" ? "L" : "R"}
            </span>
          )}
          {beyondCap && (
            <span className="shrink-0 rounded bg-muted px-1 py-0.5 text-[9px] font-medium text-muted-foreground">
              lvl {node.depth_level}
            </span>
          )}
        </div>
      </div>

      {node.profile && (
        <Badge status={node.profile.status} label={STATUS_LABELS[node.profile.status] ?? node.profile.status} />
      )}
      {hasChildren && !isExpanded && (
        <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          +{countDescendants(node)}
        </span>
      )}
    </div>
  );

  return (
    <div
      style={ownIndent ? { paddingInlineStart: ownIndent } : undefined}
      className={ownIndent ? "border-s border-border" : undefined}
    >
      {row}
      {hasChildren && isExpanded && (
        <div>
          {node.children.map((child) => (
            <TreeRow key={child.id} node={child} depth={depth + 1} expandedIds={expandedIds} onToggle={onToggle} />
          ))}
        </div>
      )}
    </div>
  );
}

export function CollapsibleNetworkTree({
  roots,
  emptyMessage,
}: {
  roots: TreeNode[];
  emptyMessage: React.ReactNode;
}) {
  // Root plus its direct children start expanded (two levels straight
  // away, so there's still something to look at), everything below that
  // starts collapsed - the exact depth where this switches barely
  // matters since every node keeps its own toggle regardless.
  const defaultExpanded = useMemo(() => {
    const out = new Set<string>();
    collectIdsUpToDepth(roots, 1, 0, out);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(defaultExpanded);

  if (roots.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  function onToggle(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function expandAll() {
    const out = new Set<string>();
    collectAllIds(roots, out);
    setExpandedIds(out);
  }

  function collapseAll() {
    const out = new Set<string>();
    // Keep the roots themselves visible, just fold everything under them.
    for (const root of roots) out.add(root.id);
    setExpandedIds(out);
  }

  return (
    <div>
      <div className="mb-1 flex justify-end gap-4 text-xs font-medium text-brand-600">
        <button type="button" onClick={expandAll} className="hover:underline">
          Expand all
        </button>
        <button type="button" onClick={collapseAll} className="hover:underline">
          Collapse all
        </button>
      </div>
      {roots.map((root) => (
        <TreeRow key={root.id} node={root} depth={0} expandedIds={expandedIds} onToggle={onToggle} />
      ))}
    </div>
  );
}
