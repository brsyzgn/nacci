"use client";

import { useEffect, useRef } from "react";
import type { SlotTone } from "@/data/images";
import { FacetField } from "@/components/ui/FacetField";

/**
 * A lantern on the closing facet field. The same surface is drawn again,
 * brighter, and shown only inside a soft beam. At rest the beam wanders;
 * a fine pointer picks it up and carries it across the cut.
 * The beam sits under the section's type scrim, so the words stay readable.
 */
export function FacetBeam({ seed, tone }: { seed: number; tone: SlotTone }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let lx = 68;
    let ly = 46;
    let tx = lx;
    let ty = ly;
    let inside = false;
    let visible = false;
    let last = 0;
    let frame = 0;

    const onMove = (e: PointerEvent) => {
      if (!fine || e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const pad = 24;
      if (e.clientX < r.left - pad || e.clientX > r.right + pad || e.clientY < r.top - pad || e.clientY > r.bottom + pad) {
        inside = false;
        return;
      }
      inside = true;
      tx = ((e.clientX - r.left) / r.width) * 100;
      ty = ((e.clientY - r.top) / r.height) * 100;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!visible) {
        last = now;
        return;
      }
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      if (!inside) {
        const s = now / 1000;
        tx = 64 + Math.sin(s * 0.23) * 18;
        ty = 46 + Math.cos(s * 0.17) * 14;
      }
      const k = 1 - Math.exp(-dt / 220);
      lx += (tx - lx) * k;
      ly += (ty - ly) * k;
      el.style.setProperty("--lx", `${lx.toFixed(2)}%`);
      el.style.setProperty("--ly", `${ly.toFixed(2)}%`);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);
    window.addEventListener("pointermove", onMove, { passive: true });
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  const mask = "radial-gradient(circle at var(--lx) var(--ly), #000 0%, rgba(0,0,0,0.7) 12%, transparent 40%)";

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
      style={{ "--lx": "68%", "--ly": "46%" } as React.CSSProperties}
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at var(--lx) var(--ly), rgba(255,246,228,0.34) 0%, rgba(216,200,164,0.14) 16%, transparent 42%)",
        }}
      />
      <div className="absolute inset-0 mix-blend-screen" style={{ maskImage: mask, WebkitMaskImage: mask }}>
        <FacetField seed={seed} tone={tone} animated gain={2.6} className="h-full w-full" />
      </div>
    </div>
  );
}
