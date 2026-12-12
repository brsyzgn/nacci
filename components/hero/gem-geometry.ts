import type { GemCut, GemMaterial } from "@/types/gemstones";

/**
 * Facet geometry for the vector stand-in gemstones.
 *
 * A brilliant-cut facet pattern is built once on the unit circle, then fitted
 * to each cut's outline by casting every point along its own ray onto the
 * outline polygon — so an oval, a marquise or a radiant keep a believable
 * facet flow. Step cuts (emerald) are built from concentric rings instead.
 * Computed once at module load; render is a flat list of polygons.
 */

type Pt = readonly [number, number];
interface RawFacet {
  pts: Pt[];
  base: number; // base tone of the facet role
}
export interface Facet {
  points: string;
  /** 0 (shadow) … 1 (highlight) */
  tone: number;
}
export interface GemShape {
  facets: Facet[];
  /** Where the specular glint sits, in art coordinates. */
  glint: Pt;
}

const LIGHT = (-135 * Math.PI) / 180; // light from the upper-left
const pol = (deg: number, r: number): Pt => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [Math.cos(a) * r, Math.sin(a) * r];
};
const hash = (i: number) => {
  const s = Math.sin(i * 12.9898 + 7.233) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};
// Snap values that round to zero to a plain 0 — `sin(π)`-style residue is ±1e-17 and differs in sign
// between Node (SSR) and the browser, which would otherwise print "-0.000" vs "0.000" and break hydration.
const f = (v: number) => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3);

/* ---------- outlines (all within [-1, 1]) ---------- */

function ellipse(rx: number, ry: number, steps = 72): Pt[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [Math.cos(a) * rx, Math.sin(a) * ry] as const;
  });
}

function superellipse(rx: number, ry: number, exp: number, steps = 72): Pt[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [
      Math.sign(c) * Math.pow(Math.abs(c), 2 / exp) * rx,
      Math.sign(s) * Math.pow(Math.abs(s), 2 / exp) * ry,
    ] as const;
  });
}

function chamferedRect(hw: number, hh: number, ch: number): Pt[] {
  return [
    [-hw + ch, -hh],
    [hw - ch, -hh],
    [hw, -hh + ch],
    [hw, hh - ch],
    [hw - ch, hh],
    [-hw + ch, hh],
    [-hw, hh - ch],
    [-hw, -hh + ch],
  ];
}

/** Regular pentagon, a vertex pointing up, its corners trimmed a little. */
function pentagonOutline(trim = 0.1): Pt[] {
  const v = Array.from({ length: 5 }, (_, i) => pol(i * 72, 1));
  const out: Pt[] = [];
  for (let i = 0; i < 5; i++) {
    const a = v[i];
    const b = v[(i + 1) % 5];
    out.push([a[0] + (b[0] - a[0]) * trim, a[1] + (b[1] - a[1]) * trim] as const);
    out.push([a[0] + (b[0] - a[0]) * (1 - trim), a[1] + (b[1] - a[1]) * (1 - trim)] as const);
  }
  return out;
}

function marquiseOutline(hw: number): Pt[] {
  const side = (sign: 1 | -1) =>
    Array.from({ length: 13 }, (_, i) => {
      const t = -1 + (i / 12) * 2;
      return [sign * hw * (1 - Math.pow(Math.abs(t), 1.85)), t] as const;
    });
  const right = side(1);
  const left = side(-1).reverse();
  return [...right, ...left.slice(1, -1)];
}

function pearOutline(): Pt[] {
  const a = 0.82;
  return Array.from({ length: 72 }, (_, i) => {
    const t = (i / 72) * Math.PI * 2;
    return [a * Math.sin(t) * Math.sin(t / 2), -Math.cos(t)] as const;
  });
}

/* ---------- ray fitting ---------- */

/** Distance from `origin` to the polygon boundary along (dx, dy). */
function rayToPolygon(poly: Pt[], origin: Pt, dx: number, dy: number): number {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    const ex = x2 - x1;
    const ey = y2 - y1;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((x1 - origin[0]) * ey - (y1 - origin[1]) * ex) / den;
    const u = ((x1 - origin[0]) * dy - (y1 - origin[1]) * dx) / den;
    if (t > 1e-6 && u >= -1e-6 && u <= 1 + 1e-6 && t < best) best = t;
  }
  return Number.isFinite(best) ? best : 1;
}

/* ---------- facet patterns ---------- */

function brilliantPattern(): RawFacet[] {
  const out: RawFacet[] = [];
  const T = (k: number) => pol(22.5 + 45 * k, 0.5);
  const S = (k: number) => pol(45 * k, 0.72);
  const G = (k: number) => pol(22.5 + 45 * k, 1);
  const Gm = (k: number) => pol(45 * k, 1);
  for (let k = 0; k < 8; k++) {
    out.push({ pts: [[0, 0], T(k), T(k + 1)], base: 0.7 });
    out.push({ pts: [T(k), T(k + 1), S(k + 1)], base: 0.62 });
    out.push({ pts: [T(k), S(k), G(k), S(k + 1)], base: 0.5 });
    out.push({ pts: [S(k), G(k - 1), Gm(k)], base: 0.38 });
    out.push({ pts: [S(k), Gm(k), G(k)], base: 0.42 });
  }
  return out;
}
const BRILLIANT = brilliantPattern();

function fitBrilliant(outline: Pt[] | null, origin: Pt = [0, 0]): RawFacet[] {
  if (!outline) return BRILLIANT;
  return BRILLIANT.map(({ pts, base }) => ({
    base,
    pts: pts.map(([x, y]) => {
      const r = Math.hypot(x, y);
      if (r < 1e-9) return origin;
      const dx = x / r;
      const dy = y / r;
      const R = rayToPolygon(outline, origin, dx, dy);
      return [origin[0] + dx * r * R, origin[1] + dy * r * R] as const;
    }),
  }));
}

function stepPattern(outline: Pt[], rings: number[]): RawFacet[] {
  const out: RawFacet[] = [];
  const ring = (s: number) => outline.map(([x, y]) => [x * s, y * s] as const);
  for (let r = 0; r < rings.length - 1; r++) {
    const a = ring(rings[r]);
    const b = ring(rings[r + 1]);
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length;
      out.push({ pts: [a[i], a[j], b[j], b[i]], base: 0.42 + (r % 2) * 0.16 });
    }
  }
  out.push({ pts: ring(rings[rings.length - 1]), base: 0.74 });
  return out;
}

/* ---------- shading ---------- */

function shade(raw: RawFacet[]): Facet[] {
  return raw.map(({ pts, base }, i) => {
    let cx = 0;
    let cy = 0;
    for (const [x, y] of pts) {
      cx += x;
      cy += y;
    }
    cx /= pts.length;
    cy /= pts.length;
    const phi = Math.atan2(cy, cx);
    const tone = Math.min(1, Math.max(0.04, base + 0.34 * Math.cos(phi - LIGHT) + 0.2 * hash(i)));
    return { points: pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" "), tone };
  });
}

function recentre(raw: RawFacet[]): RawFacet[] {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const { pts } of raw) {
    for (const [x, y] of pts) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  const ox = (minX + maxX) / 2;
  const oy = (minY + maxY) / 2;
  return raw.map(({ pts, base }) => ({ base, pts: pts.map(([x, y]) => [x - ox, y - oy] as const) }));
}

const BUILDERS: Record<GemCut, () => { raw: RawFacet[]; glint: Pt }> = {
  round: () => ({ raw: fitBrilliant(null), glint: [-0.3, -0.34] }),
  oval: () => ({ raw: fitBrilliant(ellipse(0.78, 1)), glint: [-0.22, -0.4] }),
  cushion: () => ({ raw: fitBrilliant(superellipse(0.92, 0.92, 3.3)), glint: [-0.3, -0.32] }),
  radiant: () => ({ raw: fitBrilliant(chamferedRect(0.76, 0.98, 0.26)), glint: [-0.24, -0.38] }),
  princess: () => ({ raw: fitBrilliant(chamferedRect(0.86, 0.86, 0.02)), glint: [-0.32, -0.32] }),
  leonardo: () => ({ raw: fitBrilliant(pentagonOutline()), glint: [-0.2, -0.3] }),
  marquise: () => ({ raw: fitBrilliant(marquiseOutline(0.46)), glint: [-0.1, -0.42] }),
  pear: () => ({ raw: fitBrilliant(pearOutline(), [0, 0.16]), glint: [-0.2, -0.1] }),
  emerald: () => ({
    raw: stepPattern(chamferedRect(0.7, 0.96, 0.3), [1, 0.8, 0.62, 0.45, 0.3]),
    glint: [-0.2, -0.46],
  }),
};

const shapes = new Map<GemCut, GemShape>();
export function getGemShape(cut: GemCut): GemShape {
  const hit = shapes.get(cut);
  if (hit) return hit;
  const { raw, glint } = BUILDERS[cut]();
  const shape: GemShape = { facets: shade(recentre(raw)), glint };
  shapes.set(cut, shape);
  return shape;
}

/* ---------- palettes ---------- */

export interface GemPalette {
  shadow: string;
  mid: string;
  light: string;
  /** Hairline between facets. */
  edge: string;
  /** Soft reflection halo painted behind the stone (cheap, static). */
  halo: string;
  /** Whether the stone gets a white specular glint. */
  sparkle: boolean;
}

export const PALETTES: Record<GemMaterial, GemPalette> = {
  diamond: {
    shadow: "#232930",
    mid: "#c9d1da",
    light: "#ffffff",
    edge: "rgba(255,255,255,0.42)",
    halo: "rgba(255,255,255,0.10)",
    sparkle: true,
  },
  ruby: {
    shadow: "#1d0306",
    mid: "#8a0f24",
    light: "#f0566c",
    edge: "rgba(255,170,180,0.28)",
    halo: "rgba(214,28,56,0.16)",
    sparkle: false,
  },
  sapphire: {
    shadow: "#040a22",
    mid: "#173a8c",
    light: "#78a0f2",
    edge: "rgba(170,200,255,0.28)",
    halo: "rgba(40,84,210,0.16)",
    sparkle: false,
  },
  emerald: {
    shadow: "#02110a",
    mid: "#0b6a3e",
    light: "#62d79a",
    edge: "rgba(170,255,210,0.26)",
    halo: "rgba(14,150,84,0.15)",
    sparkle: false,
  },
  "pink-diamond": {
    shadow: "#341020",
    mid: "#c0608c",
    light: "#ffdbe8",
    edge: "rgba(255,225,236,0.34)",
    halo: "rgba(240,120,170,0.12)",
    sparkle: true,
  },
  "yellow-diamond": {
    shadow: "#33260a",
    mid: "#c9a02a",
    light: "#fff0b4",
    edge: "rgba(255,244,196,0.34)",
    halo: "rgba(232,190,60,0.12)",
    sparkle: true,
  },
};

const hex = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const mix = (a: string, b: string, t: number) => {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  return `rgb(${Math.round(r1 + (r2 - r1) * t)},${Math.round(g1 + (g2 - g1) * t)},${Math.round(b1 + (b2 - b1) * t)})`;
};

export function facetColour(p: GemPalette, tone: number): string {
  return tone < 0.5 ? mix(p.shadow, p.mid, tone * 2) : mix(p.mid, p.light, (tone - 0.5) * 2);
}
