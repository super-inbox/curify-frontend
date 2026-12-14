"use client";

import { useEffect, useRef } from "react";
import { trackEvent } from "@/services/useTracking";

/** The drawer stays mounted offscreen. Count the first visible header per opening. */
export function useAuthDrawerExposure(mode: "signin" | "signup" | null, loading: boolean) {
  const header = useRef<HTMLDivElement>(null);
  const recorded = useRef(false);

  useEffect(() => {
    if (!mode) {
      recorded.current = false;
      return;
    }
    const target = header.current;
    if (!target || loading || recorded.current || typeof IntersectionObserver === "undefined") return;

    let active = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!active || recorded.current || document.hidden || !entry?.isIntersecting || entry.intersectionRatio < 0.5) return;
      recorded.current = true;
      observer.disconnect();
      trackEvent({ contentId: `auth-drawer:view:${mode}`, contentType: "menu_link", actionType: "view" });
    }, { threshold: 0.5 });

    // Recheck geometry after returning to a tab, even if the drawer never moved.
    const refresh = () => {
      observer.disconnect();
      if (!document.hidden && !recorded.current) observer.observe(target);
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      observer.disconnect();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [mode, loading]);

  return header;
}
