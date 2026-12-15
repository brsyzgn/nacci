import type { OrbitTier } from "@/types/gemstones";

/**
 * Pure orbit maths — no DOM, no React. The animation hook feeds these
 * functions every frame, so they stay allocation-light.
 *
 * Conceptual model: an ellipse seen slightly from above.
 *   x = cx + rx·cos θ        y = cy + ry·sin θ
 * sin θ → +1 is the FRONT (bottom of the screen, nearest the viewer),
 * sin θ → −1 is the REAR (top, farthest). Depth `d` = (1 + sin θ) / 2.
 */

export const TAU = Math.PI * 2;

/**
 * Every gemstone element is laid out in a square box of this size and only ever
 * scaled DOWN (largest on-screen stone ≈ 176 px × 1.12 selected), so the browser
 * composites it from a layer that is always at least 1:1 — never an upscaled
 * bitmap. Orbit artwork should be 3× this (768 px) for Retina.
 */
export const BASE_BOX = 256;

/** Detail card geometry — shared by the card's CSS and the orbit's selection choreography. */
export const DETAIL = {
  /** Viewport width from which the detail card is a floating right-hand panel (same as the desktop orbit tier). */
  panelMin: 1100,
  /** Panel width: clamp(380px, 30vw, 500px). */
  panelWidth: (viewport: number) => clamp(viewport * 0.3, 380, 500),
  /** Gap between the panel and the viewport edge. */
  panelInset: 32,
  /** Bottom sheet height as a fraction of the viewport, capped. */
  sheetRatio: 0.7,
  sheetMax: 640,
  /** Diameter of the stone image that overlaps the sheet's top edge. */
  sheetImage: 168,
} as const;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

/** CSS-style cubic-bezier easing (Newton–Raphson, with bisection fallback). */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-5) return sampleY(t);
      const slope = slopeX(t);
      if (Math.abs(slope) < 1e-6) break;
      t -= err / slope;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    while (lo < hi) {
      const v = sampleX(t);
      if (Math.abs(v - x) < 1e-5) break;
      if (x > v) lo = t;
      else hi = t;
      t = (hi - lo) / 2 + lo;
      if (hi - lo < 1e-5) break;
    }
    return sampleY(t);
  };
}

/** Same curve as `--ease-luxe` in globals.css — calm start, long soft landing. */
export const easeLuxe = cubicBezier(0.22, 0.8, 0.2, 1);

export function tierForWidth(width: number): OrbitTier {
  if (width >= 1100) return "desktop";
  if (width >= 700) return "tablet";
  return "mobile";
}

interface TierSettings {
  /** Seconds for one full revolution — slow on purpose. */
  periodS: number;
  /** Size (px) of a `size: 1` stone at the very front of the orbit. */
  frontUnit: (width: number) => number;
  /** Scale / opacity / brightness at the very back, relative to the front. */
  rearScale: number;
  rearOpacity: number;
  rearBrightness: number;
  /** How much the far side of the ring narrows (perspective). 1 = none. */
  perspective: number;
  /** Tilt of the whole ring, degrees. */
  tilt: number;
  /** Mouse-parallax travel in px (front layer). Rear layers move ~half. */
  parallax: number;
}

export const TIERS: Record<OrbitTier, TierSettings> = {
  desktop: {
    periodS: 54,
    frontUnit: (w) => clamp(w * 0.094, 84, 176),
    rearScale: 0.5,
    rearOpacity: 0.34,
    rearBrightness: 0.64,
    perspective: 0.94,
    tilt: -2.5,
    parallax: 16,
  },
  tablet: {
    periodS: 52,
    frontUnit: (w) => clamp(w * 0.1, 68, 112),
    rearScale: 0.62,
    rearOpacity: 0.7,
    rearBrightness: 0.8,
    perspective: 0.96,
    tilt: -2.6,
    parallax: 0,
  },
  mobile: {
    periodS: 52,
    frontUnit: (w) => clamp(w * 0.125, 42, 58),
    rearScale: 0.66,
    rearOpacity: 0.78,
    rearBrightness: 0.84,
    perspective: 0.97,
    tilt: -2.4,
    parallax: 0,
  },
};

export interface OrbitGeometry {
  tier: OrbitTier;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** Front size of a `size: 1` stone, px. */
  unit: number;
  tiltRad: number;
  /** θ at uniform arc-length fractions — see `thetaFromFraction`. */
  arc: Float32Array;
  /**
   * Phone and tablet travel a rounded frame around the copy (local lx, ly,
   * constant arc length, closed). Desktop stays on the ellipse and leaves this null.
   */
  path: Float32Array | null;
}

const ARC_STEPS = 256;
/** 0 = stones evenly spaced in angle, 1 = evenly spaced along the path. */
const ARC_BLEND = 0.85;

/**
 * On a wide, flat ellipse, equal angles bunch stones together on the short
 * sides and spread them out at the front and back. This table re-spaces them
 * by distance along the path so the ring keeps an even rhythm — and stones
 * can never pile into each other at the sides.
 */
function buildArcTable(rx: number, ry: number): Float32Array {
  const samples = ARC_STEPS * 4;
  const cumulative = new Float64Array(samples + 1);
  for (let i = 1; i <= samples; i++) {
    const th = ((i - 0.5) / samples) * TAU;
    cumulative[i] =
      cumulative[i - 1] + Math.hypot(rx * Math.sin(th), ry * Math.cos(th)) * (TAU / samples);
  }
  const total = cumulative[samples];
  const table = new Float32Array(ARC_STEPS + 1);
  let j = 0;
  for (let i = 0; i <= ARC_STEPS; i++) {
    const target = (i / ARC_STEPS) * total;
    while (j < samples && cumulative[j + 1] < target) j++;
    const span = cumulative[j + 1] - cumulative[j] || 1;
    table[i] = ((j + (target - cumulative[j]) / span) / samples) * TAU;
  }
  return table;
}

/** Orbit fraction (0–1, one revolution) → angle θ, blending angle- and arc-length spacing. */
export function thetaFromFraction(u: number, arc: Float32Array): number {
  const f = u - Math.floor(u);
  const x = f * ARC_STEPS;
  const i = Math.min(Math.floor(x), ARC_STEPS - 1);
  const t = x - i;
  const byArc = arc[i] + (arc[i + 1] - arc[i]) * t;
  return lerp(f * TAU, byArc, ARC_BLEND);
}

/** Orbit fraction → point on a framed path, in the same local space as the ellipse. */
export function pointOnPath(u: number, path: Float32Array): { x: number; y: number } {
  const f = u - Math.floor(u);
  const x = f * ARC_STEPS;
  const i = Math.min(Math.floor(x), ARC_STEPS - 1);
  const t = x - i;
  const o = i * 2;
  return {
    x: path[o] + (path[o + 2] - path[o]) * t,
    y: path[o + 1] + (path[o + 3] - path[o + 1]) * t,
  };
}

/**
 * Closed rounded rectangle, constant speed, starting at the right-hand side and
 * travelling downward (toward the front). Coordinates are local: +y is down.
 */
function buildFramePath(rx: number, ry: number, cr: number): Float32Array {
  const r = Math.max(8, Math.min(cr, rx - 4, ry - 4));
  const straightH = 2 * (rx - r);
  const straightV = 2 * (ry - r);
  const arc = (Math.PI / 2) * r;
  const perim = 2 * straightH + 2 * straightV + 4 * arc;
  const rightLower = ry - r;

  const at = (dist: number) => {
    let d = dist;
    if (d <= rightLower) return { x: rx, y: d };
    d -= rightLower;
    if (d <= arc) {
      const ang = d / r;
      return { x: rx - r + Math.cos(ang) * r, y: ry - r + Math.sin(ang) * r };
    }
    d -= arc;
    if (d <= straightH) return { x: rx - r - d, y: ry };
    d -= straightH;
    if (d <= arc) {
      const ang = Math.PI / 2 + d / r;
      return { x: -rx + r + Math.cos(ang) * r, y: ry - r + Math.sin(ang) * r };
    }
    d -= arc;
    if (d <= straightV) return { x: -rx, y: ry - r - d };
    d -= straightV;
    if (d <= arc) {
      const ang = Math.PI + d / r;
      return { x: -rx + r + Math.cos(ang) * r, y: -ry + r + Math.sin(ang) * r };
    }
    d -= arc;
    if (d <= straightH) return { x: -rx + r + d, y: -ry };
    d -= straightH;
    if (d <= arc) {
      const ang = (Math.PI * 3) / 2 + d / r;
      return { x: rx - r + Math.cos(ang) * r, y: -ry + r + Math.sin(ang) * r };
    }
    d -= arc;
    return { x: rx, y: -ry + r + d };
  };

  const table = new Float32Array((ARC_STEPS + 1) * 2);
  for (let i = 0; i <= ARC_STEPS; i++) {
    const p = at((i / ARC_STEPS) * perim);
    table[i * 2] = p.x;
    table[i * 2 + 1] = p.y;
  }
  return table;
}

/** The copy column the orbit must not cross: bottom edge and half-width, px, in hero coordinates. */
export interface KeepOut {
  /** Bottom of the buttons — the front arc passes beneath this. */
  bottom: number;
  halfWidth: number;
  /** Top of the eyebrow — the rear arc passes above this. */
  top: number;
}

/** How much of a front stone may be cropped by the hero's bottom edge when space is tight. */
const CROP_ALLOWANCE: Record<OrbitTier, number> = { desktop: 0.3, tablet: 0.08, mobile: 0.08 };

/**
 * Orbit geometry from the hero's box.
 *
 * Desktop is a wide ellipse: the front arc passes beneath the call-to-action,
 * and when the viewport is too short the ring is lowered (front stones may
 * rise from the bottom edge) before the stones are scaled down a little.
 *
 * Phone and tablet cannot enclose a tall column with an ellipse that also
 * stays on screen, so every stone travels a rounded frame around the measured
 * copy. The loop, the fifteen stones and the desktop ellipse are unchanged.
 */
export function computeGeometry(
  width: number,
  height: number,
  tier: OrbitTier,
  keep: KeepOut | null = null,
): OrbitGeometry {
  const s = TIERS[tier];
  let unit = s.frontUnit(width);
  const cx = width / 2;

  if (tier !== "desktop") {
    return frameGeometry(width, height, tier, keep, unit, s.tilt);
  }

  let cy = height * 0.53;
  const margin = width >= 1360 ? 72 : 28; // keeps clear of the scroll cue
  let ry = Math.min(height * 0.3, height - cy - unit * 0.55 - 26);
  let rx = Math.min(width / 2 - unit * 0.4 - margin, ry * 3.2);

  if (keep) {
    const clearance = 16;
    // Top edge of a front stone at the moment it enters the copy column.
    const column = Math.sqrt(Math.max(0, 1 - (keep.halfWidth / rx) ** 2));
    const edge = () => cy + ry * column - 0.47 * unit;
    let deficit = keep.bottom + clearance - edge();
    if (deficit > 0) {
      const maxCy = height + CROP_ALLOWANCE.desktop * unit - ry - 0.5 * unit;
      cy = Math.min(cy + deficit, Math.max(cy, maxCy));
      deficit = keep.bottom + clearance - edge();
      if (deficit > 0) unit -= Math.min(deficit / 0.47, unit * 0.18);
    }
  }

  rx = Math.max(rx, 120);
  ry = Math.max(ry, 64);
  return {
    tier,
    cx: Math.round(cx),
    cy: Math.round(cy),
    rx,
    ry,
    unit,
    tiltRad: (s.tilt * Math.PI) / 180,
    arc: buildArcTable(rx, ry),
    path: null,
  };
}

/**
 * A rounded rectangle whose stone centres sit one radius-and-gap outside the
 * copy, and whose own outer edge stays inside the hero. Stones shrink until
 * that lane exists; they are never dropped and the ring never stops.
 */
function frameGeometry(
  width: number,
  height: number,
  tier: OrbitTier,
  keep: KeepOut | null,
  unit0: number,
  tilt: number,
): OrbitGeometry {
  const mobile = tier === "mobile";
  const margin = mobile ? 6 : 12;
  const header = mobile ? 78 : 88;
  const gap0 = mobile ? 14 : 18;
  const floor = mobile ? 36 : 48;
  // Body of a size:1 stone, plus a sliver of its halo.
  const reach = (u: number) => u * 0.5;

  const box = keep ?? {
    top: height * 0.3,
    bottom: height * 0.72,
    halfWidth: Math.min(width * 0.32, mobile ? 140 : 280),
  };

  let unit = unit0;
  let gap = gap0;
  for (let i = 0; i < 14; i++) {
    const need = gap + 2 * reach(unit);
    const side = width / 2 - box.halfWidth - margin;
    const above = box.top - header;
    const below = height - box.bottom - margin;
    if (need <= side && need <= above && need <= below) break;
    if (unit > floor) unit = Math.max(floor, unit * 0.9);
    else if (gap > 8) gap -= 2;
    else break;
  }

  const R = reach(unit);
  const halfH = Math.max(24, (box.bottom - box.top) / 2);
  let rx = box.halfWidth + gap + R;
  let ry = halfH + gap + R;
  const cy = (box.top + box.bottom) / 2;

  // Stay inside the hero even when the lane is shorter than a full clearance.
  rx = Math.min(rx, width / 2 - margin - R);
  ry = Math.min(ry, cy - (header + R), height - margin - R - cy);
  rx = Math.max(rx, box.halfWidth + 8);
  ry = Math.max(ry, halfH + 8);

  const cr = Math.min(mobile ? 20 : 32, rx * 0.32, ry * 0.14);
  return {
    tier,
    cx: Math.round(width / 2),
    cy: Math.round(cy),
    rx,
    ry,
    unit,
    tiltRad: (tilt * Math.PI) / 180,
    arc: new Float32Array(0),
    path: buildFramePath(rx, ry, cr),
  };
}

export interface DepthSample {
  /** 0 = rear, 1 = front. */
  d: number;
  scale: number;
  opacity: number;
  brightness: number;
  /** Discrete blur level in px (0 | 0.5 | 1 | 1.5) — changes rarely, by design. */
  blur: number;
}

/** Depth → visual weight. Gentle curves: the effect must read as light, not as a filter. */
export function sampleDepth(sinTheta: number, tier: OrbitTier, out: DepthSample): DepthSample {
  const s = TIERS[tier];
  const d = (1 + sinTheta) / 2;
  const near = Math.pow(d, 1.15);
  out.d = d;
  out.scale = lerp(s.rearScale, 1, near);
  out.opacity = lerp(s.rearOpacity, 1, smoothstep(d / 0.8));
  out.brightness = lerp(s.rearBrightness, 1.04, near);
  out.blur = d > 0.34 ? 0 : d > 0.2 ? 0.5 : d > 0.1 ? 1 : 1.5;
  return out;
}
