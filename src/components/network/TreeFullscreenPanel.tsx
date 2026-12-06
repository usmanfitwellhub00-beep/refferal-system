"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Download } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { NetworkTreeDiagram } from "@/components/network/NetworkTreeDiagram";
import { CollapsibleNetworkTree } from "@/components/network/CollapsibleNetworkTree";
import { downloadTreeImage } from "@/lib/downloadTreeImage";
import type { TreeNode } from "@/lib/networkTree";

// Hosts the SM's hierarchy: the full branching diagram (NetworkTreeDiagram)
// on tablet/desktop (sm+), and the existing simple indented list
// (NetworkTreeView - the same component the GM's /dashboard/network page
// already uses) on phones, where tiny branching cards have no room to
// breathe and a straightforward list reads better. Also adds a true
// full-screen toggle for the diagram - the browser's own Fullscreen API,
// so it natively covers the sidebar/topbar/browser chrome too with zero
// coordination needed with GMShell - for seeing a wide tree at full size
// on a laptop screen.
//
// `roots`/`emptyMessage` are plain serializable data (see TreeNode in
// lib/networkTree.ts - strings/numbers/nested plain objects only, no
// ObjectId or function values), so passing them here as props from the
// Server Component tree/page.tsx is safe.
export function TreeFullscreenPanel({
  roots,
  emptyMessage,
}: {
  roots: TreeNode[];
  emptyMessage: React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const hasTree = roots.length > 0;

  useEffect(() => {
    function onChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  async function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // Fullscreen can be blocked (iOS Safari, some embedded contexts,
      // user gesture requirements) - the toggle just silently has no
      // effect there; the tree is still fully usable without it.
    }
  }

  // Draws the FULL tree (every node, regardless of what's currently
  // expanded/collapsed on the phone view or scrolled into view on
  // desktop) onto a canvas and downloads it as a PNG - works the same
  // way on mobile and desktop since it never touches the DOM the two
  // views render, it draws straight from `roots`. A brief disabled state
  // just covers the (usually instant) canvas work so a second tap can't
  // double-trigger the download.
  function handleDownload() {
    setIsExporting(true);
    try {
      downloadTreeImage(roots, "Your network", "network-tree.png");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div
      ref={containerRef}
      className={isFullscreen ? "h-screen w-screen overflow-auto bg-background p-4 sm:p-6" : ""}
    >
      <Card>
        {hasTree && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: "var(--brand-600)" }}
                />
                You
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="rounded px-1 py-0.5 text-[10px] font-bold"
                  style={{ background: "#dbeafe", color: "#1d4ed8" }}
                >
                  L
                </span>
                Left wing
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="rounded px-1 py-0.5 text-[10px] font-bold"
                  style={{ background: "#fce7f3", color: "#be185d" }}
                >
                  R
                </span>
                Right wing
              </span>
              <span className="hidden sm:inline">Scroll sideways to see more of the tree.</span>
              <span className="sm:hidden">Tap the arrow next to a name to expand that branch.</span>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent disabled:opacity-60"
              >
                <Download size={14} />
                Download tree
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent sm:inline-flex"
              >
                {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                {isFullscreen ? "Exit full screen" : "View full screen"}
              </button>
            </div>
          </div>
        )}

        <div className="sm:hidden">
          <CollapsibleNetworkTree roots={roots} emptyMessage={emptyMessage} />
        </div>
        <div className="hidden sm:block">
          <NetworkTreeDiagram roots={roots} emptyMessage={emptyMessage} />
        </div>
      </Card>
    </div>
  );
}
