import type { TreeNode } from "@/lib/networkTree";

// Renders the FULL hierarchy (every node, regardless of what's currently
// expanded/collapsed or scrolled into view on screen) onto an off-screen
// <canvas> and downloads it as a PNG - a plain function, not a React
// component, so it has no server/client boundary concerns; it's only
// ever called from inside a "use client" component's onClick handler,
// where canvas/document/URL are all available. Drawn directly on canvas
// (not a DOM screenshot via html2canvas/dom-to-image) specifically so it
// doesn't depend on installing a new package - nothing here needs npm
// install, and it can't be thrown off by CSS the way a DOM-rasterizing
// library can.
const CARD_W = 168;
const CARD_H = 96;
const GAP_X = 36;
const LEVEL_H = 148;
const MARGIN = 48;
const HEADER_H = 72;

type Positioned = { node: TreeNode; depth: number; x: number };

function layout(roots: TreeNode[]): { positioned: Positioned[]; maxSlot: number; maxDepth: number } {
  const positioned: Positioned[] = [];
  let nextSlot = 0;
  let maxDepth = 0;

  function visit(node: TreeNode, depth: number): number {
    maxDepth = Math.max(maxDepth, depth);
    if (node.children.length === 0) {
      const slot = nextSlot++;
      positioned.push({ node, depth, x: slot });
      return slot;
    }
    const childSlots = node.children.map((child) => visit(child, depth + 1));
    const x = (childSlots[0] + childSlots[childSlots.length - 1]) / 2;
    positioned.push({ node, depth, x });
    return x;
  }

  for (const root of roots) visit(root, 0);

  return { positioned, maxSlot: Math.max(0, nextSlot - 1), maxDepth };
}

function initials(name: string) {
  return name.replace(/\s*\(you\)\s*$/i, "").trim().charAt(0).toUpperCase() || "?";
}

function statusColors(status: string | undefined): { bg: string; fg: string } {
  switch (status) {
    case "active":
    case "approved":
      return { bg: "#d1fae5", fg: "#065f46" };
    case "pending":
    case "pending_payment":
      return { bg: "#fef3c7", fg: "#92400e" };
    case "rejected":
      return { bg: "#fee2e2", fg: "#991b1b" };
    default:
      return { bg: "#f1f5f9", fg: "#334155" };
  }
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function truncateToWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = text.slice(0, mid) + "...";
    if (ctx.measureText(candidate).width <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return lo === 0 ? "..." : text.slice(0, lo) + "...";
}

export function downloadTreeImage(roots: TreeNode[], title = "Your network", filename = "network-tree.png") {
  if (typeof document === "undefined" || roots.length === 0) return;

  const { positioned, maxSlot, maxDepth } = layout(roots);

  const width = MARGIN * 2 + (maxSlot + 1) * CARD_W + maxSlot * GAP_X;
  const height = HEADER_H + MARGIN + (maxDepth + 1) * CARD_H + maxDepth * (LEVEL_H - CARD_H) + MARGIN;

  const canvas = document.createElement("canvas");
  const scale = 2; // sharper output on retina/high-dpi screens
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(scale, scale);

  // Background
  ctx.fillStyle = "#f5f5f7";
  ctx.fillRect(0, 0, width, height);

  // Header
  ctx.fillStyle = "#1a1a1a";
  ctx.font = "bold 20px sans-serif";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(title, MARGIN, 34);
  ctx.font = "12px sans-serif";
  ctx.fillStyle = "#6b7280";
  const dateLabel = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  ctx.fillText(`Referral Portal - exported ${dateLabel}`, MARGIN, 54);

  function slotX(x: number) {
    return MARGIN + x * (CARD_W + GAP_X) + CARD_W / 2;
  }
  function depthY(depth: number) {
    return HEADER_H + MARGIN + depth * LEVEL_H;
  }

  const byId = new Map(positioned.map((p) => [p.node.id, p]));

  // Connector lines first, so cards paint cleanly over their endpoints.
  ctx.strokeStyle = "#d4d4d8";
  ctx.lineWidth = 2;
  for (const { node, depth, x } of positioned) {
    if (node.children.length === 0) continue;
    const parentCx = slotX(x);
    const parentBottomY = depthY(depth) + CARD_H;
    const spineY = parentBottomY + (LEVEL_H - CARD_H) / 2;
    const childXs = node.children.map((c) => slotX(byId.get(c.id)!.x));
    const firstX = Math.min(...childXs);
    const lastX = Math.max(...childXs);

    // Trunk down from the parent.
    ctx.beginPath();
    ctx.moveTo(parentCx, parentBottomY);
    ctx.lineTo(parentCx, spineY);
    ctx.stroke();

    // Horizontal spine across the children (collapses to a single point,
    // i.e. nothing extra drawn, when there's only one child).
    if (firstX !== lastX) {
      ctx.beginPath();
      ctx.moveTo(firstX, spineY);
      ctx.lineTo(lastX, spineY);
      ctx.stroke();
    }

    // Drop into each child.
    for (const childX of childXs) {
      ctx.beginPath();
      ctx.moveTo(childX, spineY);
      ctx.lineTo(childX, depthY(depth + 1));
      ctx.stroke();
    }
  }

  // Cards
  for (const { node, depth, x } of positioned) {
    const isRoot = depth === 0;
    const cx = slotX(x);
    const topY = depthY(depth);
    const left = cx - CARD_W / 2;
    const name = node.profile?.full_name ?? "Unknown member";

    roundedRect(ctx, left, topY, CARD_W, CARD_H, 12);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = isRoot ? 2.5 : 1;
    ctx.strokeStyle = isRoot ? "#560591" : "#e2e2e2";
    ctx.stroke();

    // Wing + level tag row
    ctx.font = "bold 9px sans-serif";
    let tagX = left + 12;
    const tagY = topY + 18;
    if (node.wing) {
      const wingColor = node.wing === "left" ? { bg: "#dbeafe", fg: "#1d4ed8" } : { bg: "#fce7f3", fg: "#be185d" };
      const label = node.wing === "left" ? "L" : "R";
      const w = ctx.measureText(label).width + 10;
      roundedRect(ctx, tagX, tagY - 11, w, 15, 4);
      ctx.fillStyle = wingColor.bg;
      ctx.fill();
      ctx.fillStyle = wingColor.fg;
      ctx.fillText(label, tagX + 5, tagY);
      tagX += w + 6;
    }
    ctx.font = "9px sans-serif";
    ctx.fillStyle = "#9ca3af";
    ctx.fillText(`lvl ${node.depth_level}`, tagX, tagY);

    // Avatar
    const avatarR = isRoot ? 17 : 15;
    const avatarCx = cx;
    const avatarCy = topY + 40;
    ctx.beginPath();
    ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
    ctx.fillStyle = isRoot ? "#560591" : node.wing === "right" ? "#fce7f3" : "#dbeafe";
    ctx.fill();
    ctx.fillStyle = isRoot ? "#ffffff" : node.wing === "right" ? "#be185d" : "#1d4ed8";
    ctx.font = `bold ${isRoot ? 13 : 12}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(initials(name), avatarCx, avatarCy + 4);
    ctx.textAlign = "left";

    // Name
    ctx.font = "bold 12px sans-serif";
    ctx.fillStyle = "#1a1a1a";
    const displayName = truncateToWidth(ctx, name, CARD_W - 16);
    const nameWidth = ctx.measureText(displayName).width;
    ctx.fillText(displayName, cx - nameWidth / 2, topY + 66);

    // Status pill
    if (node.profile) {
      const { bg, fg } = statusColors(node.profile.status);
      const label = node.profile.status
        ? node.profile.status.charAt(0).toUpperCase() + node.profile.status.slice(1).replace(/_/g, " ")
        : "";
      ctx.font = "9px sans-serif";
      const pillW = ctx.measureText(label).width + 16;
      const pillX = cx - pillW / 2;
      const pillY = topY + 76;
      roundedRect(ctx, pillX, pillY, pillW, 16, 8);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.fillText(label, cx, pillY + 11);
      ctx.textAlign = "left";
    }
  }

  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
