"use client";

import { useEffect, useRef } from "react";
import type { Dictionary } from "@/content/en";
import { GeometricConstruction } from "./GeometricConstruction";
import { LeonardoDiamond } from "./LeonardoDiamond";
import { LeonardoScrollIndicator } from "./LeonardoScrollIndicator";
import { RenaissancePortrait } from "./RenaissancePortrait";

/**
 * Leonardo da Vinci Cut — the exhibition entrance.
 *
 * Seven independent layers, each controllable from CSS (see `.leo-*` in
 * globals.css):
 *
 *   1  near-black ground            .leo-hero background
 *   2  Renaissance portrait         .leo-l-portrait
 *   3  vignette / darkness          .leo-vignette (+ .leo-glow behind the stone)
 *   4  geometric construction       .leo-l-geo
 *   5  headline                     .leo-l-headline
 *   6  rotating diamond             .leo-l-diamond
 *   7  micro-copy / scroll cue      .leo-foot
 *
 * The component only publishes three numbers on the root as CSS custom
 * properties — `--p` (scroll depth 0→1) and `--mx` / `--my` (pointer, −1→1) —
 * and every layer decides, in CSS, what to do with them. Nothing re-renders.
 * Both are disabled under prefers-reduced-motion; pointer depth is also
 * disabled on touch.
 */
export function LeonardoHero({ l }: { l: Dictionary["leonardo"] }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // --- scroll depth ---
    let scrollFrame = 0;
    const readScroll = () => {
      scrollFrame = 0;
      const h = el.offsetHeight || 1;
      const p = Math.min(1, Math.max(0, window.scrollY / h));
      el.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(readScroll);
    };
    readScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // --- pointer depth (eased by time, not by frame, so it feels the same at 60 and 120 Hz and never chases) ---
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let moveFrame = 0;
    let lastTick = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, lastTick ? (now - lastTick) / 1000 : 1 / 60);
      lastTick = now;
      const k = 1 - Math.exp(-3.4 * dt);
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      el.style.setProperty("--mx", cx.toFixed(4));
      el.style.setProperty("--my", cy.toFixed(4));
      if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.0008) {
        moveFrame = requestAnimationFrame(tick);
      } else {
        moveFrame = 0;
        lastTick = 0;
      }
    };
    const kick = () => {
      if (!moveFrame) {
        lastTick = 0;
        moveFrame = requestAnimationFrame(tick);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / Math.min(r.height, window.innerHeight)) * 2 - 1));
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    if (fine) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(scrollFrame);
      cancelAnimationFrame(moveFrame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const h = l.hero;

  return (
    <header ref={root} data-tone="dark" className="leo-hero">
      {/* 2 — portrait */}
      <div aria-hidden="true" className="leo-l-portrait">
        <div className="leo-portrait-in">
          <RenaissancePortrait />
        </div>
      </div>

      {/* 3 — darkness: edges, floor, and a held breath of light behind the stone */}
      <div aria-hidden="true" className="leo-vignette" />

      <div className="leo-content">
        {/* 5 — headline */}
        <div className="leo-headline">
          <div className="leo-l-headline">
            <h1 className="leo-title">
              {h.titleLines.map((line, i) => (
                <span key={line} className="leo-title-line" style={{ "--i": i } as React.CSSProperties}>
                  {line}
                  {i < h.titleLines.length - 1 ? " " : null}
                </span>
              ))}
            </h1>
          </div>
        </div>

        <div className="leo-stage">
          <div aria-hidden="true" className="leo-glow" />

          {/* 4 — construction */}
          <div aria-hidden="true" className="leo-l-geo">
            <GeometricConstruction proportionLabel={h.proportion} />
          </div>

          {/* 6 — the stone */}
          <div className="leo-l-diamond">
            <LeonardoDiamond label={h.diamondLabel} className="leo-diamond" />
          </div>
        </div>

        {/* 7 — micro-copy, annotations, scroll cue */}
        <div className="leo-foot">
          <p className="leo-desc">{l.line}</p>
          <div className="leo-annotations">
            <p className="leo-note leo-note-l">{l.title}</p>
            <LeonardoScrollIndicator label={h.scroll} target="#leo-story" ariaLabel={h.scrollTarget} />
            <p className="leo-note leo-note-r">
              <span>{l.figure.caption}</span>
              <span aria-hidden="true" className="leo-note-rule" />
              <span className="leo-note-sm">{l.figure.note}</span>
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
