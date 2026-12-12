"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Cross-page anchor links (`/tr#maison` from `/tr/references`) land before the
 * target section has streamed in, so the router's own hash scroll finds
 * nothing and the page stays at the top (or at a stale offset). This waits for
 * the element, scrolls to it, and keeps it pinned while images and reveal
 * masks settle — unless the visitor starts scrolling themselves.
 */
export function HashScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;

    let cancelled = false;
    let frame = 0;
    const timers: number[] = [];
    const stop = () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      timers.forEach(window.clearTimeout);
    };

    const align = () => {
      const el = document.getElementById(id);
      if (!el || cancelled) return false;
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const top = el.getBoundingClientRect().top + window.scrollY - pad;
      if (Math.abs(window.scrollY - top) > 2) window.scrollTo({ top, behavior: "instant" });
      return true;
    };

    const started = performance.now();
    const wait = () => {
      if (cancelled) return;
      if (align()) {
        // Re-pin while late layout (images, masks) shifts the section.
        [250, 700, 1400].forEach((ms) => timers.push(window.setTimeout(align, ms)));
        return;
      }
      if (performance.now() - started < 5000) frame = requestAnimationFrame(wait);
    };
    wait();

    const opts = { passive: true } as const;
    window.addEventListener("wheel", stop, opts);
    window.addEventListener("touchmove", stop, opts);
    window.addEventListener("keydown", stop);
    return () => {
      stop();
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [pathname]);

  return null;
}
