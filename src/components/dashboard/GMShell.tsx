"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// Lets GMSidebar collapse to an icon-only rail on desktop (lg+) and
// remembers the choice (localStorage - this is the real deployed site,
// not an in-chat preview, so that's safe here) so it doesn't reset every
// page load. GMSidebar itself is already a Client Component and reads
// this via useSidebarCollapse() - plain React context propagation, not a
// server/client prop crossing, so it's unaffected by the boundary rule
// that bit the old navItems prop (see GMSidebar.tsx's comment on that).
const SIDEBAR_COLLAPSE_KEY = "rp:sidebarCollapsed";

type SidebarCollapseState = {
  collapsed: boolean;
  toggle: () => void;
};

const SidebarCollapseContext = createContext<SidebarCollapseState>({
  collapsed: false,
  toggle: () => {},
});

export function useSidebarCollapse() {
  return useContext(SidebarCollapseContext);
}

// The actual shell markup, nested *inside* the Provider below so it can
// read the collapsed flag via context to size the content area's
// left-padding to match the sidebar's current width.
function ShellFrame({
  sidebar,
  bottomNav,
  children,
}: {
  sidebar: ReactNode;
  bottomNav: ReactNode;
  children: ReactNode;
}) {
  const { collapsed } = useSidebarCollapse();
  return (
    <div
      dir="ltr"
      className="relative min-h-screen overflow-x-hidden bg-background"
    >
      {sidebar}
      <div
        className={cn(
          "transition-[padding-inline-start] duration-200 ease-in-out",
          collapsed ? "lg:ps-20" : "lg:ps-64"
        )}
      >
        {children}
      </div>
      {bottomNav}
    </div>
  );
}

// Locale-based RTL mirroring was tried here and reverted: almost none of
// the actual body text in this portal is wired through the translation
// dictionary yet (only nav labels and a handful of "common.*" strings
// are) - mirroring the layout to RTL while the text itself stayed English
// just looked broken, not actually Urdu. Always LTR until real Urdu
// content coverage exists to go with it.
//
// `sidebar` and `bottomNav` are pre-rendered elements (GMSidebar /
// GMBottomNav, both already "use client") passed in from the Server
// Component layout - the same safe slot pattern the old single
// `children` prop already relied on, just split into three named slots
// so this component can size the middle one around the sidebar's
// collapsed width.
export function GMShell({
  sidebar,
  bottomNav,
  children,
}: {
  sidebar: ReactNode;
  bottomNav: ReactNode;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === "1");
    } catch {
      // localStorage can be unavailable (private mode, blocked storage) - ignore.
    }
  }, []);

  function toggle() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        // Ignore - the toggle still works for this page view either way.
      }
      return next;
    });
  }

  return (
    <SidebarCollapseContext.Provider value={{ collapsed, toggle }}>
      <ShellFrame sidebar={sidebar} bottomNav={bottomNav}>
        {children}
      </ShellFrame>
    </SidebarCollapseContext.Provider>
  );
}
