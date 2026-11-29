"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { Tr } from "@/components/i18n/Tr";

// How long the overlay is allowed to stay up without the route actually
// changing, so a click that doesn't lead anywhere (same-page anchor the
// detector missed, a cancelled navigation, an error) can never leave it
// stuck on screen forever.
const SAFETY_TIMEOUT_MS = 6000;

// Next's own route-level loading.tsx only appears when a Server
// Component's data fetch is slow enough to notice - on a fast local DB it
// can resolve before React ever paints the fallback, so the spinner the
// client was shown "sometimes" effectively never appeared. This overlay
// fixes that by showing the instant the viewer clicks any internal link
// to a different route, independent of fetch speed, and hides again as
// soon as the new route actually commits (pathname changes) - so it is
// centered and visible on every navigation, not just the slow ones.
export function RouteLoadingOverlay() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousPathname = useRef(pathname);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      setVisible(false);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [pathname]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const anchor = (e.target as HTMLElement)?.closest("a");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      // External link, or a same-page change (hash/query only) - no full
      // route transition is coming, so there's nothing to mask.
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;

      setVisible(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setVisible(false), SAFETY_TIMEOUT_MS);
    }

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  if (!mounted || !visible) return null;

  return createPortal(
    <div
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-[110] flex items-center justify-center bg-background/70 backdrop-blur-sm"
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-8 py-6 shadow-2xl dark:border-white/10 dark:bg-card">
        <div
          aria-hidden
          className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-brand-600"
        />
        <p className="text-sm text-muted-foreground">
          <Tr k="common.loading" />
        </p>
      </div>
    </div>,
    document.body
  );
}
