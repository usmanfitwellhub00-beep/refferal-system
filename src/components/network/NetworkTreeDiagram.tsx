import { Badge } from "@/components/ui/Badge";
import { STATUS_LABELS } from "@/lib/constants";
import type { TreeNode } from "@/lib/networkTree";

// A real branching org-chart, not an indented list (see the older
// NetworkTreeView, still used as-is on the GM's /dashboard/network page
// so that already-shipped view is untouched, and reused here too as the
// simplified mobile view - see TreeFullscreenPanel.tsx) - the client
// asked specifically for the hierarchy to look like a "tree", and an
// indented list reads as a flat outline rather than a tree once it runs
// several levels deep. Pure CSS connector lines via ::before/::after on
// <li> (a well-known technique) - no charting library, nothing to npm
// install. The outer div scrolls horizontally so width is never a
// problem; depth stays narrow wherever a node has only one child (see
// the :only-child rules below), which is exactly what a long single-file
// downline chain looks like once a subtree thins out below its first
// few fully-branched levels.
function initials(name: string) {
  return name.replace(/\s*\(you\)\s*$/i, "").trim().charAt(0).toUpperCase() || "?";
}

function TreeNodeCard({ node, isRoot }: { node: TreeNode; isRoot: boolean }) {
  const name = node.profile?.full_name ?? "Unknown member";
  return (
    <div className={`nt-card${isRoot ? " nt-card-root" : ""}`}>
      <div className="nt-card-top">
        {node.wing && (
          <span className={`nt-wing nt-wing-${node.wing}`}>{node.wing === "left" ? "L" : "R"}</span>
        )}
        <span className="nt-depth">lvl {node.depth_level}</span>
      </div>
      <div className={`nt-avatar${isRoot ? " nt-avatar-root" : ` nt-avatar-${node.wing ?? "left"}`}`}>
        {initials(name)}
      </div>
      <p className="nt-name" title={name}>
        {name}
      </p>
      {node.profile && (
        <Badge
          status={node.profile.status}
          label={STATUS_LABELS[node.profile.status] ?? node.profile.status}
        />
      )}
    </div>
  );
}

function TreeBranch({ node, depth }: { node: TreeNode; depth: number }) {
  return (
    <li>
      <TreeNodeCard node={node} isRoot={depth === 0} />
      {node.children.length > 0 && (
        <ul>
          {node.children.map((child) => (
            <TreeBranch key={child.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function NetworkTreeDiagram({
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
    <div className="nt-scroll">
      <ul className="nt-tree">
        {roots.map((root) => (
          <TreeBranch key={root.id} node={root} depth={0} />
        ))}
      </ul>
      {/* Plain CSS variables (var(--border) etc, defined in globals.css)
          instead of Tailwind classes - the sibling/parent connector
          lines need real ::before/::after border tricks that Tailwind's
          utility classes can't express, so this stays a small scoped
          stylesheet rather than fighting the utility system. Prefixed
          nt- throughout to avoid colliding with anything else in the
          app. */}
      <style>{`
        .nt-scroll {
          overflow-x: auto;
          overflow-y: hidden;
          padding: 12px 4px 24px 4px;
          -webkit-overflow-scrolling: touch;
        }
        .nt-tree, .nt-tree ul {
          display: flex;
          justify-content: center;
          list-style: none;
          margin: 0;
          padding: 0;
          /* Needed so each nested <ul>'s own ::before connector (the
             rule below, ".nt-tree ul ul::before") positions itself
             relative to THAT ul, not to whichever ancestor <li>
             happens to have position:relative - without this, the
             line computes against the wrong box and ends up collapsed
             into the row above instead of running between the two
             cards (most visible on a single-child chain, where it
             looked like the connecting line was missing/merged into
             the card above it). */
          position: relative;
        }
        .nt-tree {
          min-width: max-content;
        }
        .nt-tree ul {
          padding-top: 28px;
        }
        .nt-tree li {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 28px 10px 0 10px;
        }
        .nt-tree li::before,
        .nt-tree li::after {
          content: "";
          position: absolute;
          top: 0;
          right: 50%;
          width: 50%;
          height: 28px;
          border-top: 2px solid var(--border);
        }
        .nt-tree li::after {
          right: auto;
          left: 50%;
          border-left: 2px solid var(--border);
        }
        .nt-tree li:only-child {
          padding-top: 0;
        }
        .nt-tree li:only-child::before,
        .nt-tree li:only-child::after {
          display: none;
        }
        .nt-tree li:first-child::before,
        .nt-tree li:last-child::after {
          border: 0 none;
        }
        .nt-tree li:last-child::before {
          border-right: 2px solid var(--border);
          border-radius: 0 8px 0 0;
        }
        .nt-tree li:first-child::after {
          border-radius: 8px 0 0 0;
        }
        .nt-tree ul ul::before {
          content: "";
          position: absolute;
          top: 0;
          left: 50%;
          width: 0;
          height: 28px;
          border-left: 2px solid var(--border);
        }
        .nt-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          min-width: 116px;
          max-width: 136px;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--card);
          padding: 10px 12px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.07);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .nt-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 14px rgba(0, 0, 0, 0.1);
        }
        .nt-card-root {
          border-color: var(--brand-600);
          border-width: 2px;
          box-shadow: 0 2px 10px rgba(86, 5, 145, 0.18);
        }
        .nt-card-top {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .nt-wing {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.04em;
          border-radius: 4px;
          padding: 1px 5px;
        }
        .nt-wing-left {
          background: #dbeafe;
          color: #1d4ed8;
        }
        .nt-wing-right {
          background: #fce7f3;
          color: #be185d;
        }
        .nt-depth {
          font-size: 9px;
          color: var(--muted-foreground);
        }
        .nt-avatar {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 30px;
          height: 30px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 700;
        }
        .nt-avatar-root {
          background: var(--brand-600);
          color: #fff;
          width: 34px;
          height: 34px;
          font-size: 13px;
        }
        .nt-avatar-left {
          background: #dbeafe;
          color: #1d4ed8;
        }
        .nt-avatar-right {
          background: #fce7f3;
          color: #be185d;
        }
        .nt-name {
          font-size: 12px;
          font-weight: 600;
          color: var(--foreground);
          text-align: center;
          max-width: 124px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          margin: 0;
        }

        /* On a genuinely large screen a small tree (a member's own 1-2
           picks, or even an SM's tree before it's grown much) ends up
           looking lost in a sea of empty card space - this widens the
           cards/avatars/text themselves so the tree reads as properly
           sized for the screen it's on, rather than shrinking the empty
           space around it (which would need a max-width on the whole
           panel instead, affecting every tree size, not just small
           ones). Every property here is horizontal (width, horizontal
           padding, font-size) - vertical spacing (the 28px row-to-row
           connector height) is intentionally untouched, so this never
           changes how TALL the tree is, only how wide each card reads.
        */
        @media (min-width: 1024px) {
          .nt-tree li {
            padding-left: 20px;
            padding-right: 20px;
          }
          .nt-card {
            min-width: 170px;
            max-width: 200px;
            padding: 14px 18px;
            gap: 7px;
          }
          .nt-wing,
          .nt-depth {
            font-size: 10px;
          }
          .nt-avatar {
            width: 38px;
            height: 38px;
            font-size: 14px;
          }
          .nt-avatar-root {
            width: 44px;
            height: 44px;
            font-size: 16px;
          }
          .nt-name {
            font-size: 14px;
            max-width: 184px;
          }
        }
      `}</style>
    </div>
  );
}
