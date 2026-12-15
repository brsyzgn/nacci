"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { StageEngine } from "./stage";
import type { RingMaterial } from "./ring-engine";
import type { GemTile } from "./gem-engine";
import type { CoinTile } from "./coin-engine";

export type StageStatus = "loading" | "webgl" | "fallback";

export type StageConfig =
  | { kind: "ring"; metals: RingMaterial[] }
  | { kind: "gem"; gems: GemTile[] }
  | { kind: "coin"; tiles: CoinTile[]; /** Metal row: same coins, finer relief and a sharper frame. */ sharp?: boolean };

/**
 * Mounts a shared WebGL canvas behind a row of option buttons.
 *
 *  - The canvas is created imperatively and per mount, so React StrictMode's
 *    double effect and a lost context both stay clean.
 *  - The engine module is imported lazily — nothing is downloaded until the
 *    configurator step is actually shown.
 *  - Any failure (no WebGL2, shader error, lost context, 6 s with no frame)
 *    resolves to "fallback": the static posters stay visible. Never blank.
 */
export function useTileStage(
  rootRef: RefObject<HTMLElement | null>,
  config: StageConfig,
  opts: { reducedMotion: boolean },
): { status: StageStatus; engine: RefObject<StageEngine | null>; generation: number } {
  const [status, setStatus] = useState<StageStatus>("loading");
  // Bumped whenever a fresh engine exists, so callers can re-push their state into it.
  const [generation, setGeneration] = useState(0);
  const engineRef = useRef<StageEngine | null>(null);
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  });
  const { reducedMotion } = opts;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    let guard = 0;

    const fail = () => {
      if (cancelled) return;
      cleanup?.();
      cleanup = undefined;
      engineRef.current = null;
      setStatus("fallback");
    };

    const start = async () => {
      const slots = Array.from(root.querySelectorAll<HTMLElement>("[data-slot]"));
      if (!slots.length) return fail();

      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.className = "cfg-canvas";
      canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:0;";
      root.prepend(canvas);

      const lite = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
      const cfg = configRef.current;
      let engine: StageEngine | null = null;
      try {
        const base = { canvas, root, slots, still: reducedMotion, lite, onLost: fail };
        if (cfg.kind === "ring") {
          const { createRingEngine } = await import("./ring-engine");
          if (cancelled) return canvas.remove();
          engine = createRingEngine({ ...base, metals: cfg.metals });
        } else if (cfg.kind === "coin") {
          const { createCoinEngine } = await import("./coin-engine");
          if (cancelled) return canvas.remove();
          engine = createCoinEngine({ ...base, tiles: cfg.tiles, sharp: cfg.sharp });
        } else {
          const { createGemEngine } = await import("./gem-engine");
          if (cancelled) return canvas.remove();
          engine = createGemEngine({ ...base, gems: cfg.gems });
        }
      } catch {
        engine = null;
      }
      if (!engine) {
        canvas.remove();
        return fail();
      }

      const eng = engine;
      engineRef.current = eng;
      eng.measure();
      setGeneration((g) => g + 1);

      const ro = new ResizeObserver(() => eng.measure());
      ro.observe(root);
      const io = new IntersectionObserver(([entry]) => eng.setVisible(entry.isIntersecting), { rootMargin: "120px" });
      io.observe(root);
      // Layout can settle after fonts / entrance transitions.
      const settle = window.setTimeout(() => eng.measure(), 900);

      const waitReady = () => {
        if (cancelled) return;
        if (eng.ready) {
          window.clearTimeout(guard);
          setStatus("webgl");
        } else requestAnimationFrame(waitReady);
      };
      waitReady();
      guard = window.setTimeout(() => {
        if (!eng.ready) fail();
      }, 6000);

      cleanup = () => {
        window.clearTimeout(settle);
        window.clearTimeout(guard);
        ro.disconnect();
        io.disconnect();
        eng.destroy();
        canvas.remove();
      };
    };

    void start();
    return () => {
      cancelled = true;
      window.clearTimeout(guard);
      cleanup?.();
      engineRef.current = null;
    };
  }, [rootRef, reducedMotion]);

  return { status, engine: engineRef, generation };
}
