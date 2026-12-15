"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  BASE_BOX,
  DETAIL,
  TAU,
  TIERS,
  clamp,
  computeGeometry,
  type KeepOut,
  easeLuxe,
  lerp,
  pointOnPath,
  sampleDepth,
  smoothstep,
  thetaFromFraction,
  tierForWidth,
  type DepthSample,
  type OrbitGeometry,
} from "@/lib/orbit";
import type { OrbitStoneSpec, OrbitTier } from "@/types/gemstones";

/** Seconds from mount. The stones start entering at ~0.5 s, alongside the copy, then the ring starts to turn. */
const TIMING = {
  entranceDelay: 0.5,
  stagger: 0.06,
  entranceDuration: 1.1,
  rampStart: 1.2,
  rampDuration: 5,
} as const;

/** The ring widens by this fraction as the hero scrolls away. */
const SCROLL_EXPAND = 0.1;

/** Seconds-ish feel: how fast the selection choreography eases (higher = quicker). */
const SELECT_EASE = { in: 4.2, out: 3.2 } as const;
/** While a stone is open the whole ring slows (never stops) — spacing is preserved. */
const SELECTED_SPEED = 0.3;
/** The other stones' opacity multiplier while one is open (20–40 % visible). */
const DIM_OPACITY = 0.3;
/** Dark stones keep at least this opacity at the back of the ring, and are brightened by up to this fraction. */
const DEEP_MATERIALS: ReadonlySet<string> = new Set(["sapphire", "ruby", "emerald"]);
const DEEP_REAR_OPACITY = 0.78;
const DEEP_REAR_LIFT = 0.55;
/** Smallest hit radius (px) — a 48 px target, above the 44 px touch minimum, whatever the stone's size. */
const MIN_HIT_RADIUS = 24;

interface StoneState {
  spec: OrbitStoneSpec;
  el: HTMLElement;
  inner: HTMLDivElement | null;
  active: boolean;
  order: number;
  /** Position on the ring as a 0–1 fraction of one revolution. */
  u: number;
  hover: number;
  /** 0 → 1 while this stone is the open one. */
  sel: number;
  /** 0 → 1 while another stone is open. */
  dim: number;
  entrance: number;
  /** Last written values — DOM is only touched when these change. */
  z: number;
  blur: number;
  /** Last frame's centre / radius / depth, used for hover hit-testing. */
  x: number;
  y: number;
  radius: number;
  depth: number;
}

export interface GemstoneOrbitBindings {
  /** The absolutely-positioned layer that fills the hero. Its parent is the interaction host. */
  containerRef: RefObject<HTMLDivElement | null>;
  /** The single hover label (a `GemstoneTooltip`), positioned imperatively. */
  labelRef: RefObject<HTMLDivElement | null>;
  /** Callback refs per stone, index-aligned with `specs`. */
  stoneRefs: ReadonlyArray<{
    item: (el: HTMLButtonElement | null) => void;
    inner: (el: HTMLDivElement | null) => void;
  }>;
}

export interface GemstoneOrbitOptions {
  /** The open stone, or null. Read by the loop each frame — changing it never restarts the loop. */
  selectedId: string | null;
  /** The detail card is a right-hand panel (wide screens) rather than a bottom sheet. */
  panelMode: boolean;
  /** A stone was clicked / tapped. */
  onSelect: (id: string) => void;
  /** Empty hero area (or a hero control) was clicked while a stone is open. */
  onDismiss: () => void;
  /** Pointer / keyboard intent on a stone — used to warm its detail image. */
  onIntent?: (id: string) => void;
}

/**
 * Imperative orbit engine.
 *
 * One requestAnimationFrame loop writes `transform`, `opacity` and `filter`
 * straight to the stone elements — no React state, no re-renders, no layout
 * properties. The loop sleeps while the hero is off-screen, and does not run
 * at all under `prefers-reduced-motion` (a still composition is rendered
 * instead, re-laid-out on resize).
 */
export function useGemstoneOrbit(
  specs: readonly OrbitStoneSpec[],
  reducedMotion: boolean,
  options: GemstoneOrbitOptions,
): GemstoneOrbitBindings {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const itemEls = useRef<(HTMLButtonElement | null)[]>([]);
  const innerEls = useRef<(HTMLDivElement | null)[]>([]);

  // Latest options, read by the loop without re-running the effect (or re-rendering per frame).
  const optionsRef = useRef(options);
  const renderOnce = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    optionsRef.current = options;
  });
  // Reduced motion has no loop: repaint the still composition when the selection changes.
  useEffect(() => {
    renderOnce.current?.();
  }, [options.selectedId, options.panelMode]);

  const stoneRefs = useMemo(
    () =>
      specs.map((_, i) => ({
        item: (el: HTMLButtonElement | null) => {
          itemEls.current[i] = el;
        },
        inner: (el: HTMLDivElement | null) => {
          innerEls.current[i] = el;
        },
      })),
    [specs],
  );

  useEffect(() => {
    const container = containerRef.current;
    const host = container?.parentElement;
    if (!container || !host) return;
    const label = labelRef.current;

    const stones: StoneState[] = [];
    specs.forEach((spec, i) => {
      const el = itemEls.current[i];
      if (!el) return;
      stones.push({
        spec,
        el,
        inner: innerEls.current[i] ?? null,
        active: true,
        order: 0,
        u: 0,
        hover: 0,
        sel: 0,
        dim: 0,
        entrance: 0,
        z: -1,
        blur: -1,
        x: 0,
        y: 0,
        radius: 0,
        depth: 0,
      });
    });

    const finePointer =
      !reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let geo: OrbitGeometry | null = null;
    let hostHeight = 0;
    let tier: OrbitTier | null = null;
    // Reduced motion: a still composition — entrance already complete, ring at rest.
    let clock = reducedMotion ? 1000 : 0;
    let scroll = 0;
    let scrollTarget = 0;
    const parallax = { x: 0, y: 0 };
    const parallaxTarget = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0, active: false };
    let hovered = -1;
    let focused = -1;
    let pointerCursor = false;
    let labelAbove = false;
    let labelH = 44;
    let speedMul = 1;
    let hostTop = 0;
    let hostWidth = 0;
    const indexById = new Map<string, number>();
    stones.forEach((st, i) => indexById.set(st.spec.id, i));
    const sample: DepthSample = { d: 0, scale: 1, opacity: 1, brightness: 1, blur: 0 };

    /* ---------- layout (resize) ---------- */
    // The copy block marks the strip the ring must not cross (`data-orbit-keepout`).
    // Measured with offsetTop/Height so entrance and scroll transforms don't skew it.
    const keepEl = host.querySelector<HTMLElement>("[data-orbit-keepout]");
    const copyEl = host.querySelector<HTMLElement>("[data-orbit-copy]");
    const measureKeep = (): KeepOut | null => {
      const origin = (el: HTMLElement) => {
        let y = 0;
        let node: HTMLElement | null = el;
        while (node && node !== host) {
          y += node.offsetTop;
          node = node.offsetParent as HTMLElement | null;
        }
        return y;
      };
      // Phone and tablet frame the whole column. Desktop still clears the button row only.
      if (tierForWidth(hostWidth) !== "desktop" && copyEl) {
        const top = origin(copyEl);
        return { top, bottom: top + copyEl.offsetHeight, halfWidth: copyEl.offsetWidth / 2 };
      }
      if (!keepEl) return null;
      const buttons = origin(keepEl);
      const ceiling = host.querySelector<HTMLElement>("[data-orbit-ceiling]");
      return {
        bottom: buttons + keepEl.offsetHeight,
        halfWidth: keepEl.offsetWidth / 2,
        top: ceiling ? origin(ceiling) : 0,
      };
    };

    const layout = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      hostHeight = h;
      hostWidth = w;
      hostTop = host.getBoundingClientRect().top;
      const nextTier = tierForWidth(w);
      geo = computeGeometry(w, h, nextTier, measureKeep());

      if (nextTier !== tier) {
        tier = nextTier;
        let order = 0;
        for (const s of stones) {
          const p = s.spec.placement[nextTier];
          const on = p !== undefined;
          if (on) {
            s.u = p;
            s.order = order++;
          }
          if (on !== s.active) {
            s.active = on;
            s.el.style.display = on ? "" : "none";
          }
        }
        hovered = -1;
        focused = -1;
        label?.setAttribute("data-visible", "false");
      }
    };

    /** Front-most stone whose (generous) hit circle contains the point — positions from the last frame. */
    const hitAt = (px: number, py: number): number => {
      let best = -1;
      let hit = -1;
      for (let i = 0; i < stones.length; i++) {
        const s = stones[i];
        if (!s.active || s.entrance < 0.7) continue;
        const dx = px - s.x;
        const dy = py - s.y;
        const r = Math.max(s.radius * 1.1, MIN_HIT_RADIUS);
        if (dx * dx + dy * dy <= r * r && s.depth + s.sel > best) {
          best = s.depth + s.sel;
          hit = i;
        }
      }
      return hit;
    };

    /* ---------- one frame ---------- */
    // `elapsed` is wall-clock (entrance choreography stays on schedule even on a slow
    // frame); `dt` is clamped so a hitch can never make the ring jump.
    const render = (elapsed: number) => {
      const g = geo;
      if (!g || !tier) return;
      const dt = Math.min(elapsed, 0.05);
      clock += elapsed;
      const cfg = TIERS[tier];
      const motion = reducedMotion ? 0 : 1;

      const kPar = 1 - Math.exp(-dt * 2.6);
      parallax.x += (parallaxTarget.x - parallax.x) * kPar;
      parallax.y += (parallaxTarget.y - parallax.y) * kPar;
      scroll += (scrollTarget - scroll) * (1 - Math.exp(-dt * 5));

      const ramp = reducedMotion ? 0 : smoothstep((clock - TIMING.rampStart) / TIMING.rampDuration);
      const rate = 1 / cfg.periodS; // revolutions per second
      const sinTilt = Math.sin(g.tiltRad);
      const cosTilt = Math.cos(g.tiltRad);

      const opts = optionsRef.current;
      const selIdx = opts.selectedId ? (indexById.get(opts.selectedId) ?? -1) : -1;
      const panel = opts.panelMode;
      const snap = reducedMotion ? 1 : 0; // no loop → no easing: settle instantly

      // The ring slows while a stone is open, but never stops.
      speedMul += (((selIdx >= 0 ? SELECTED_SPEED : 1) - speedMul) * (1 - Math.exp(-dt * 2.4))) || 0;
      if (reducedMotion) speedMul = 1;

      // Where the open stone is steered: panel mode keeps it clear of the card; sheet mode brings it to the sheet's top edge.
      const panelEdge = hostWidth - (DETAIL.panelWidth(hostWidth) + DETAIL.panelInset * 2);
      const viewportH = window.innerHeight;
      const sheetTop = viewportH - Math.min(viewportH * DETAIL.sheetRatio, DETAIL.sheetMax);
      const targetX = hostWidth / 2;
      const targetY = sheetTop - hostTop;

      // Hover: front-most stone under the pointer, else the keyboard-focused one.
      let hit = -1;
      if (finePointer && pointer.active) hit = hitAt(pointer.x, pointer.y);
      if (hit < 0 && focused >= 0) hit = focused;

      for (let i = 0; i < stones.length; i++) {
        const s = stones[i];
        if (!s.active) continue;

        const e = reducedMotion
          ? 1
          : easeLuxe((clock - TIMING.entranceDelay - s.order * TIMING.stagger) / TIMING.entranceDuration);
        s.entrance = e;

        const hoverTarget = i === hit ? 1 : 0;
        s.hover += (hoverTarget - s.hover) * (1 - Math.exp(-dt * (hoverTarget ? 5 : 3)) || snap);
        const isSel = i === selIdx;
        s.sel += ((isSel ? 1 : 0) - s.sel) * (1 - Math.exp(-dt * (isSel ? SELECT_EASE.in : SELECT_EASE.out)) || snap);
        s.dim += ((selIdx >= 0 && !isSel ? 1 : 0) - s.dim) * (1 - Math.exp(-dt * SELECT_EASE.out) || snap);
        if (snap) {
          s.sel = isSel ? 1 : 0;
          s.dim = selIdx >= 0 && !isSel ? 1 : 0;
        }
        s.u = (s.u + rate * dt * ramp * speedMul) % 1; // hover never slows the ring; an open card only calms it

        let sinT: number;
        let cosT: number;
        let lx: number;
        let ly: number;
        if (g.path) {
          // Rounded frame: stones stay on the path (entrance scales them, it does not pull them onto the type).
          const p = pointOnPath(s.u, g.path);
          sinT = clamp(p.y / g.ry, -1, 1);
          cosT = clamp(p.x / g.rx, -1, 1);
          sampleDepth(sinT, tier, sample);
          const persp = lerp(cfg.perspective, 1, sample.d);
          const grow = 1 + SCROLL_EXPAND * scroll;
          lx = p.x * grow * persp;
          ly = p.y * grow;
        } else {
          const theta = thetaFromFraction(s.u, g.arc);
          sinT = Math.sin(theta);
          cosT = Math.cos(theta);
          sampleDepth(sinT, tier, sample);
          // Position on the (slightly foreshortened) ellipse, then tilt the ring.
          const persp = lerp(cfg.perspective, 1, sample.d);
          const grow = (1 + SCROLL_EXPAND * scroll) * lerp(0.93, 1, e);
          lx = g.rx * grow * cosT * persp;
          ly = g.ry * grow * sinT * persp;
        }
        let x = g.cx + lx * cosTilt - ly * sinTilt;
        let y = g.cy + lx * sinTilt + ly * cosTilt;

        // Parallax: nearer layers travel further; rear layers about half.
        const layer = lerp(0.45, 1, sample.d) * cfg.parallax;
        x += parallax.x * layer;
        y += parallax.y * layer * 0.6;
        const sel = easeLuxe(s.sel);

        const sway = Math.sin(clock * 0.5 + s.spec.phase * TAU);
        let scale =
          sample.scale * lerp(0.72, 1, e) * (1 + 0.07 * s.hover + 0.12 * sel) * (g.unit * s.spec.size) / BASE_BOX;
        y += sway * s.spec.float * sample.scale * motion;

        if (sel > 0) {
          if (panel) {
            // Keeps orbiting, but rides along the card's left edge instead of passing beneath it.
            x -= Math.max(0, x + s.radius - panelEdge) * 0.9 * sel;
          } else {
            // Drifts to the sheet's top edge (the sheet's own image takes over) — a little orbit motion stays in it.
            x = lerp(x, targetX + (x - g.cx) * 0.03, sel);
            y = lerp(y, targetY + sway * 3, sel);
            scale = lerp(scale, DETAIL.sheetImage / BASE_BOX, sel);
          }
        }
        // A stone turning on its way round: tilts toward the side it travels to.
        const rot = lerp(s.spec.rotation + 7 * cosT + sway * 2.2 * motion, 0, panel ? 0 : sel * 0.9);

        // Deep-coloured stones (sapphire, ruby, emerald) are dark on a dark hero: at the rear the
        // depth dimming would erase them, so their opacity floor and brightness are lifted there.
        const deep = DEEP_MATERIALS.has(s.spec.material);
        const rearOpacity = deep ? Math.max(sample.opacity, DEEP_REAR_OPACITY) : sample.opacity;
        const rearBrightness = deep ? sample.brightness * (1 + DEEP_REAR_LIFT * (1 - sample.d)) : sample.brightness;

        const lit = lerp(Math.min(1, rearOpacity + 0.25 * s.hover), 1, sel);
        // Sheet mode: the stone melts into the sheet's own image once it arrives.
        const handOff = panel ? 0 : smoothstep((sel - 0.55) / 0.4);
        const opacity = clamp(
          lit * lerp(1, DIM_OPACITY, s.dim) * (1 - handOff) * e * (1 - 0.9 * scroll),
          0,
          1,
        );
        const brightness = lerp(rearBrightness + 0.14 * s.hover, 1.06, sel);

        const el = s.el;
        el.style.transform = `translate3d(${(x - BASE_BOX / 2).toFixed(2)}px,${(y - BASE_BOX / 2).toFixed(2)}px,0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.filter = `brightness(${brightness.toFixed(3)})`;

        const depthZ = Math.round(sample.d * 100) + (i === hit ? 1 : 0);
        // The phone frame already clears the type. Depth still reads through size and
        // light, and a selected stone rises above the sheet.
        const z = sel > 0.02 ? 150 : tier === "desktop" ? depthZ : Math.min(depthZ, 40);
        if (z !== s.z) {
          s.z = z;
          el.style.zIndex = String(z);
        }

        // Depth blur: discrete, tiny, never on phones, and rewritten only when the level changes.
        const blur = tier === "mobile" || i === hit || sel > 0.02 ? 0 : sample.blur;
        if (s.inner && blur !== s.blur) {
          s.blur = blur;
          s.inner.style.filter = blur ? `blur(${blur}px)` : "";
        }

        s.x = x;
        s.y = y;
        s.radius = (BASE_BOX / 2) * scale * 0.92;
        s.depth = sample.d;
      }

      if (hit !== hovered) {
        hovered = hit;
        if (label) {
          if (hit >= 0) {
            const copy = stones[hit].spec.copy;
            const [l1, l2] = [label.children[0], label.children[1]];
            if (l1) l1.textContent = copy.shortLabel;
            if (l2) l2.textContent = copy.subLabel;
          }
          if (hit >= 0) labelH = label.offsetHeight;
          label.setAttribute("data-visible", hit >= 0 ? "true" : "false");
        }
        if (hit >= 0) opts.onIntent?.(stones[hit].spec.id);
        const wantPointer = hit >= 0 && pointer.active;
        if (wantPointer !== pointerCursor) {
          pointerCursor = wantPointer;
          host.style.cursor = wantPointer ? "pointer" : "";
        }
      }
      if (label && hovered >= 0) {
        const s = stones[hovered];
        // Below the stone — unless that would run past the hero's bottom edge (where the page turns
        // light) or the bottom of the screen; then above it. Hysteresis stops it flickering between the two.
        const room = Math.min(hostHeight, window.innerHeight - hostTop) - 10;
        const below = s.y + s.radius + 14;
        if (labelAbove ? below + labelH < room - 28 : below + labelH > room) labelAbove = !labelAbove;
        const labelY = labelAbove ? s.y - s.radius - 14 - labelH : below;
        label.style.transform = `translate3d(${s.x.toFixed(1)}px,${labelY.toFixed(1)}px,0) translateX(-50%)`;
      }
    };

    /* ---------- input ---------- */
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      const overUi = e.target instanceof Element && e.target.closest("a, button") !== null;
      pointer.active = !overUi;
      parallaxTarget.x = clamp((pointer.x / r.width) * 2 - 1, -1, 1);
      parallaxTarget.y = clamp((pointer.y / r.height) * 2 - 1, -1, 1);
    };
    const onPointerLeave = () => {
      pointer.active = false;
      parallaxTarget.x = 0;
      parallaxTarget.y = 0;
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      // Stone buttons handle their own (keyboard) activation.
      if (t.closest("[data-gem]")) return;
      const opts = optionsRef.current;
      // Hero controls keep their own behaviour; an open card is just dismissed first.
      if (t.closest("a, button, input, select, textarea, label")) {
        if (opts.selectedId) opts.onDismiss();
        return;
      }
      const r = host.getBoundingClientRect();
      const hit = hitAt(e.clientX - r.left, e.clientY - r.top);
      if (hit >= 0) opts.onSelect(stones[hit].spec.id);
      else if (opts.selectedId) opts.onDismiss();
    };
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target;
      const id = t instanceof Element ? t.closest("[data-gem]")?.getAttribute("data-gem") : null;
      // Only keyboard focus shows the label (focus-visible); a mouse-driven programmatic focus must not.
      focused = id && t instanceof Element && t.matches(":focus-visible") ? (indexById.get(id) ?? -1) : -1;
      if (reducedMotion) render(0);
    };
    const onFocusOut = () => {
      focused = -1;
      if (reducedMotion) render(0);
    };
    const onScroll = () => {
      const r = host.getBoundingClientRect();
      hostTop = r.top;
      scrollTarget = r.height ? clamp(-r.top / r.height, 0, 1) : 0;
    };

    /* ---------- loop (sleeps off-screen) ---------- */
    let raf = 0;
    let last = 0;
    let running = false;
    const tick = (now: number) => {
      const elapsed = last ? Math.min((now - last) / 1000, 0.5) : 0;
      last = now;
      render(elapsed);
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running || reducedMotion) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    layout();
    if (reducedMotion) render(0);
    renderOnce.current = reducedMotion ? () => render(0) : null;
    host.addEventListener("click", onClick);
    container.addEventListener("focusin", onFocusIn);
    container.addEventListener("focusout", onFocusOut);

    const resizeObserver = new ResizeObserver(() => {
      layout();
      if (reducedMotion) render(0);
    });
    resizeObserver.observe(container);
    // Copy reflow (web fonts, locale) moves the keep-out strip without resizing the hero.
    if (copyEl) resizeObserver.observe(copyEl);
    if (keepEl?.offsetParent) resizeObserver.observe(keepEl.offsetParent);

    let intersection: IntersectionObserver | null = null;
    if (reducedMotion) {
      // Still composition: nothing else to run.
    } else {
      onScroll();
      scroll = scrollTarget;
      host.addEventListener("pointermove", onPointerMove, { passive: true });
      host.addEventListener("pointerleave", onPointerLeave);
      window.addEventListener("scroll", onScroll, { passive: true });
      intersection = new IntersectionObserver(
        (entries) => {
          if (entries[entries.length - 1]?.isIntersecting) start();
          else stop();
        },
        { threshold: 0 },
      );
      intersection.observe(host);
    }

    return () => {
      stop();
      renderOnce.current = null;
      host.style.cursor = "";
      host.removeEventListener("click", onClick);
      container.removeEventListener("focusin", onFocusIn);
      container.removeEventListener("focusout", onFocusOut);
      resizeObserver.disconnect();
      intersection?.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, [specs, reducedMotion]);

  return { containerRef, labelRef, stoneRefs };
}
