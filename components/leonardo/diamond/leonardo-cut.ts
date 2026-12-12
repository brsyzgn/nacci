/**
 * Leonardo da Vinci Cut — pentagonal stone, built the way a cutter designs it.
 *
 * A faceted stone is defined by its facets' planes (azimuth around the axis,
 * pitch from horizontal, and where the plane sits), not by hand-placed
 * vertices. The stone is the intersection of those half-spaces; every facet
 * polygon is what is left of its plane after all the other planes have cut it.
 * That makes every facet exactly planar and the solid exactly convex, which is
 * what the diamond shader needs (it traces light against the same planes).
 *
 * The design follows the cut's own logic — the golden pentagon:
 *   - the girdle outline is a regular pentagon (5 edge planes) with its five
 *     corners very slightly trimmed, as a cutter does to protect them;
 *   - the table is a pentagon whose inradius is 1/φ of the girdle's;
 *   - 5 bezel kites run from the table corners to the girdle corners;
 *   - 5 star + 5 upper-girdle facets sit over the edges (azimuth 72°·k);
 *   - the pavilion is a pinwheel: mains radiate from the culet, three per
 *     corner (a ridge plus two flanks) and one per edge, with a steeper
 *     lower-girdle facet carried by each girdle edge, so the light is
 *     returned from a radially structured kaleidoscope.
 *
 * Units: girdle circumradius 1, +Y up, table on top, culet below.
 */

import type { Vec3 } from "./geometry";

export interface CutFacet {
  kind: string;
  v: Vec3[];
  n: Vec3;
  d: number;
}

export interface CutGeometry {
  facets: CutFacet[];
  /** Flat-shaded triangle soup (CCW seen from outside). */
  positions: Float32Array;
  normals: Float32Array;
  /** vec4 per facet: (nx, ny, nz, d). */
  planes: Float32Array;
  vertexCount: number;
  radius: number;
}

export interface CutProportions {
  /** Half-thickness of the girdle band. */
  girdleHalf: number;
  /** Corner trim: distance of the corner flats from the axis (the sharp corner is at 1). */
  cornerRadius: number;
  /** Crown height above the girdle top. */
  crownHeight: number;
  /** Table inradius ÷ girdle inradius. */
  tableRatio: number;
  /** Crown pitches (degrees from horizontal). */
  bezelPitch: number;
  starPitch: number;
  upperGirdlePitch: number;
  /** Pavilion pitches. */
  mainCornerPitch: number;
  mainEdgePitch: number;
  lowerGirdlePitch: number;
  /** Flanking mains: azimuth offset from the corner and pitch. */
  flankOffset: number;
  flankPitch: number;
}

const PHI = (1 + Math.sqrt(5)) / 2;
const D2R = Math.PI / 180;
/** Inradius of the unit-circumradius regular pentagon. */
const RHO = Math.cos(36 * D2R);

export const LEONARDO: CutProportions = {
  girdleHalf: 0.016,
  cornerRadius: 0.945,
  crownHeight: 0.255,
  tableRatio: 1 / PHI,
  bezelPitch: 38,
  starPitch: 8,
  upperGirdlePitch: 52,
  mainCornerPitch: 40,
  mainEdgePitch: 41,
  lowerGirdlePitch: 52,
  flankOffset: 12,
  flankPitch: 38,
};

type Plane = { kind: string; n: Vec3; d: number };

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** A plane that faces outward at `azimuth`, tilted `pitch` from horizontal (up = crown, down = pavilion), through `point`. */
function facetPlane(kind: string, azimuth: number, pitch: number, up: boolean, point: Vec3): Plane {
  const a = azimuth * D2R;
  const p = pitch * D2R;
  const n: Vec3 = [Math.sin(p) * Math.cos(a), (up ? 1 : -1) * Math.cos(p), Math.sin(p) * Math.sin(a)];
  return { kind, n, d: dot(n, point) };
}

const polar = (azimuth: number, r: number, y: number): Vec3 => [
  Math.cos(azimuth * D2R) * r,
  y,
  Math.sin(azimuth * D2R) * r,
];

/** Keep the part of a convex polygon with n·p ≤ d (Sutherland–Hodgman against one plane). */
function clip(poly: Vec3[], n: Vec3, d: number, eps = 1e-9): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const sa = dot(n, a) - d;
    const sb = dot(n, b) - d;
    if (sa <= eps) out.push(a);
    if ((sa < -eps && sb > eps) || (sa > eps && sb < -eps)) {
      const t = sa / (sa - sb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  }
  return out;
}

function polygonArea(v: Vec3[], n: Vec3): number {
  let s = 0;
  for (let i = 1; i < v.length - 1; i++) {
    const c = cross(
      [v[i][0] - v[0][0], v[i][1] - v[0][1], v[i][2] - v[0][2]],
      [v[i + 1][0] - v[0][0], v[i + 1][1] - v[0][1], v[i + 1][2] - v[0][2]],
    );
    s += dot(c, n);
  }
  return Math.abs(s) / 2;
}

/** The planes of the cut, in cutting order. */
export function leonardoPlanes(p: CutProportions = LEONARDO): Plane[] {
  const gh = p.girdleHalf;
  const yTable = gh + p.crownHeight;
  const planes: Plane[] = [];

  // Girdle: five edges, five trimmed corners (vertical).
  for (let k = 0; k < 5; k++) {
    planes.push({ kind: "girdle", n: [Math.cos(72 * k * D2R), 0, Math.sin(72 * k * D2R)], d: RHO });
    const av = 72 * k + 36;
    planes.push({ kind: "girdleCorner", n: [Math.cos(av * D2R), 0, Math.sin(av * D2R)], d: p.cornerRadius });
  }

  // Crown.
  planes.push({ kind: "table", n: [0, 1, 0], d: yTable });
  for (let k = 0; k < 5; k++) {
    const av = 72 * k + 36;
    const ae = 72 * k;
    planes.push(facetPlane("bezel", av, p.bezelPitch, true, polar(av, p.cornerRadius, gh)));
    planes.push(facetPlane("star", ae, p.starPitch, true, polar(ae, p.tableRatio * RHO, yTable)));
    planes.push(facetPlane("upperGirdle", ae, p.upperGirdlePitch, true, polar(ae, RHO, gh)));
  }

  // Pavilion.
  const culetY = -gh - (p.cornerRadius * Math.tan(p.mainCornerPitch * D2R) - 0 * gh);
  const culet: Vec3 = [0, culetY, 0];
  for (let k = 0; k < 5; k++) {
    const av = 72 * k + 36;
    const ae = 72 * k;
    planes.push(facetPlane("main", av, p.mainCornerPitch, false, culet));
    // Two flanking mains per corner turn each corner ridge into a fan.
    for (const s of [-1, 1]) {
      planes.push(
        facetPlane("main", av + s * p.flankOffset, p.flankPitch, false, polar(av, p.cornerRadius, -gh)),
      );
    }
    planes.push(facetPlane("main", ae, p.mainEdgePitch, false, culet));
    // Lower girdle: steeper facet carried by the girdle's whole lower edge.
    planes.push(facetPlane("lowerGirdle", ae, p.lowerGirdlePitch, false, polar(ae, RHO, -gh)));
  }
  return planes;
}

export function buildLeonardoCut(p: CutProportions = LEONARDO): CutGeometry {
  const planes = leonardoPlanes(p);
  const facets: CutFacet[] = [];
  const pos: number[] = [];
  const nor: number[] = [];
  const pl: number[] = [];

  planes.forEach((plane, i) => {
    const n = norm(plane.n);
    // In-plane basis (u × v = n).
    const helper: Vec3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = norm(cross(helper, n));
    const v = cross(n, u);
    const c: Vec3 = [n[0] * plane.d, n[1] * plane.d, n[2] * plane.d];
    const S = 8;
    let poly: Vec3[] = (
      [
        [-S, -S],
        [S, -S],
        [S, S],
        [-S, S],
      ] as [number, number][]
    ).map(([a, b]) => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b, c[2] + u[2] * a + v[2] * b]);
    for (let j = 0; j < planes.length && poly.length >= 3; j++) {
      if (j === i) continue;
      const o = planes[j];
      poly = clip(poly, norm(o.n), o.d);
    }
    if (poly.length < 3 || polygonArea(poly, n) < 1e-5) return;
    // Drop numerically duplicated corners.
    const clean = poly.filter((q, k) => {
      const r = poly[(k + 1) % poly.length];
      return Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]) > 1e-7;
    });
    if (clean.length < 3) return;
    facets.push({ kind: plane.kind, v: clean, n, d: plane.d });
    pl.push(n[0], n[1], n[2], plane.d);
    for (let k = 1; k < clean.length - 1; k++) {
      for (const q of [clean[0], clean[k], clean[k + 1]]) {
        pos.push(q[0], q[1], q[2]);
        nor.push(n[0], n[1], n[2]);
      }
    }
  });

  let radius = 0;
  for (const f of facets) for (const q of f.v) radius = Math.max(radius, Math.hypot(q[0], q[1], q[2]));

  return {
    facets,
    positions: new Float32Array(pos),
    normals: new Float32Array(nor),
    planes: new Float32Array(pl),
    vertexCount: pos.length / 3,
    radius,
  };
}
