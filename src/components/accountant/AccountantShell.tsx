"use client";

import type { ReactNode } from "react";
// Locale-based RTL mirroring was tried here and reverted: almost none of
// the actual body text in this portal is wired through the translation
// dictionary yet (only nav labels and a handful of "common.*" strings
// are) - mirroring the layout to RTL while the text itself stayed English
// just looked broken, not actually Urdu. Always LTR until real Urdu
// content coverage exists to go with it.
export function AccountantShell({ children }: { children: ReactNode }) {
  return (
    <div
      dir="ltr"
      className="relative min-h-screen overflow-x-hidden bg-background"
    >
      {children}
    </div>
  );
}
