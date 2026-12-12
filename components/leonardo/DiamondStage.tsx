"use client";

import { useEffect, useRef } from "react";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Maximum tilt in degrees. Deliberately tiny — the stone should feel heavy, not toy-like. */
const TILT = 4.5;

/**
 * Museum-grade pointer response for the diamond exhibit.
 *
 * The stone leans a few degrees toward the cursor and a soft highlight drifts
 * across its facets. Everything is driven by CSS custom properties written on
 * one element inside a rAF — no React state, no re-render, no layout. The
 * effect is skipped entirely for touch input, `prefers-reduced-motion`, and
 * while the exhibit is off-screen.
 */
export function DiamondStage({
  children,
  figure,
}: {
  children: React.ReactNode;
  /** Optional museum-label caption under the stone. */
  figure?: { caption: string; note: string };
}) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    let frame = 0;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(el);

    const onMove = (e: PointerEvent) => {
      if (!visible) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const nx = clamp((e.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 2), -1, 1);
        const ny = clamp((e.clientY - (rect.top + rect.height / 2)) / (window.innerHeight / 2), -1, 1);
        el.style.setProperty("--ry", `${(nx * TILT).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(-ny * TILT).toFixed(2)}deg`);
        el.style.setProperty("--lx", `${(50 + nx * 30).toFixed(1)}%`);
        el.style.setProperty("--ly", `${(42 + ny * 30).toFixed(1)}%`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <figure>
      <div ref={stage} style={{ perspective: "1400px" }}>
        <div className="relative transition-transform duration-[1100ms] ease-luxe [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] motion-reduce:transition-none">
          {children}
          {/* Highlight that travels across the facets (octagonal stone ≈ 89% of the frame) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5.4%] rounded-full opacity-70 mix-blend-screen"
            style={{
              background:
                "radial-gradient(circle at var(--lx,50%) var(--ly,42%), rgba(255,250,235,0.26), rgba(255,250,235,0) 46%)",
            }}
          />
        </div>
      </div>
      {figure ? (
        <figcaption className="mt-10 flex items-baseline gap-4 text-pearl/55">
          <span className="label-caps shrink-0 text-champagne-soft">{figure.caption}</span>
          <span aria-hidden="true" className="h-px w-10 shrink-0 bg-pearl/25" />
          <span className="text-[0.8125rem] font-light italic leading-relaxed">{figure.note}</span>
        </figcaption>
      ) : null}
    </figure>
  );
}
