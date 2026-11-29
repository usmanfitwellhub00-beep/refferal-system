"use client";

import { useEffect, useRef } from "react";
import { idleLogout } from "@/actions/auth";

// Auto sign-out after this long with no mouse/keyboard/touch/scroll activity
// on the page. Handles the "left it open and walked away" case.
const IDLE_LIMIT_MS = 15 * 60 * 1000; // 15 minutes

const ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
] as const;

// Mounted once inside Navbar/AdminSidebar, which only render on
// authenticated pages. Calls the idleLogout server action directly (no
// client-side auth SDK needed) once the page has been idle long enough.
export function IdleLogout() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    function resetTimer() {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (!cancelled) void idleLogout();
      }, IDLE_LIMIT_MS);
    }

    ACTIVITY_EVENTS.forEach((event) =>
      window.addEventListener(event, resetTimer, { passive: true })
    );
    resetTimer();

    return () => {
      cancelled = true;
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, resetTimer));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return null;
}
