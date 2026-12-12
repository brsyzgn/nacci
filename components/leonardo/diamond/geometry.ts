/**
 * Round-brilliant geometry, built from first principles.
 *
 * The stone is a convex polyhedron of 73 planar facets (1 table, 8 star,
 * 8 bezel, 16 upper-girdle, 16 girdle, 16 lower-girdle, 8 pavilion mains).
 * Every facet is also exported as an exact plane — the diamond shader traces
 * light through the stone against those planes, so the optics are computed
 * from the real geometry, not painted on.
 *
 * Planarity is not assumed, it is constructed: star and lower-girdle vertices
 * are placed on the bezel / main edge lines so every quad is exactly flat.
 *
 * NOTE — this is the generic modern round brilliant, used as a stand-in. It is
 * NOT the geometry of the Leonardo da Vinci Cut. Replace `buildBrilliant()`
 * with the maison's verified facet model once supplied (any convex facet set
 * works: the renderer only needs positions, normals and planes).
 *
 * Units: girdle radius 1, +Y up, table on top.
 */

export type Vec3 = [number, number, number];

export interface BrilliantProportions {
  /** Table corner radius ÷ girdle radius. */
  tableRadius: number;
  /** Crown height above the girdle (girdle radius = 1). */
  crownHeight: number;
  /** Pavilion depth below the girdle. */
  pavilionDepth: number;
  /** Half-thickness of the girdle band. */
  girdleHalf: number;
  /** Radius of the star-facet points. */
  starRadius: number;
  /** Radius of the lower-girdle points. */
  lowerRadius: number;
}

export const IDEAL: BrilliantProportions = {
  tableRadius: 0.57 / Math.cos(Math.PI / 8),
  crownHeight: 0.3,
  pavilionDepth: 0.86,
  girdleHalf: 0.016,
  starRadius: 0.8,
  lowerRadius: 0.8,
};

export interface Facet {
  kind: "table" | "star" | "bezel" | "upperGirdle" | "girdle" | "lowerGirdle" | "main";
  /** Vertices in order. */
  v: Vec3[];
  /** Outward unit normal. */
  n: Vec3;
  /** Plane offset: dot(n, p) = d for every p on the facet. */
  d: number;
}

export interface BrilliantGeometry {
  facets: Facet[];
  /** Flat-shaded triangle soup. */
  positions: Float32Array;
  normals: Float32Array;
  /** vec4 per facet: (nx, ny, nz, d). */
  planes: Float32Array;
  vertexCount: number;
  /** Bounding radius (for camera framing). */
  radius: number;
}

const deg = (a: number) => (a * Math.PI) / 180;
const polar = (angleDeg: number, r: number, y: number): Vec3 => [Math.cos(deg(angleDeg)) * r, y, Math.sin(deg(angleDeg)) * r];

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Newell's method — robust for any planar polygon. */
function polygonNormal(v: Vec3[]): Vec3 {
  let x = 0;
  let y = 0;
  let z = 0;
  for (let i = 0; i < v.length; i++) {
    const a = v[i];
    const b = v[(i + 1) % v.length];
    x += (a[1] - b[1]) * (a[2] + b[2]);
    y += (a[2] - b[2]) * (a[0] + b[0]);
    z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return norm([x, y, z]);
}

export function buildBrilliant(p: BrilliantProportions = IDEAL): BrilliantGeometry {
  const gh = p.girdleHalf;
  const yTable = gh + p.crownHeight;
  const yCulet = -gh - p.pavilionDepth;
  const half = Math.cos(deg(22.5));

  // --- Crown ---------------------------------------------------------------
  const T = (k: number) => polar(45 * k, p.tableRadius, yTable);
  const Gm = (k: number) => polar(45 * k, 1, gh); // girdle, under bezel tips
  const Gh = (k: number) => polar(45 * k + 22.5, 1, gh); // girdle, mid-gap

  // Star points sit exactly on the bezel's table→girdle edge line, so each
  // bezel kite is perfectly planar.
  const rSMirror = p.starRadius * half; // radial coordinate inside the bezel's mirror plane
  const tS = (rSMirror - p.tableRadius) / (1 - p.tableRadius);
  const yS = yTable + (gh - yTable) * tS;
  const S = (k: number) => polar(45 * k + 22.5, p.starRadius, yS);

  // --- Pavilion ------------------------------------------------------------
  const C: Vec3 = [0, yCulet, 0];
  const Gm2 = (k: number) => polar(45 * k, 1, -gh);
  const Gh2 = (k: number) => polar(45 * k + 22.5, 1, -gh);
  const rLMirror = p.lowerRadius * half;
  const yL = -gh - p.pavilionDepth * (1 - rLMirror);
  const L = (k: number) => polar(45 * k + 22.5, p.lowerRadius, yL);

  const raw: { kind: Facet["kind"]; v: Vec3[] }[] = [];
  const wrap = (k: number) => ((k % 8) + 8) % 8;

  raw.push({ kind: "table", v: Array.from({ length: 8 }, (_, k) => T(k)) });
  for (let k = 0; k < 8; k++) {
    raw.push({ kind: "star", v: [T(k), S(k), T(wrap(k + 1))] });
    raw.push({ kind: "bezel", v: [T(k), S(k), Gm(k), S(wrap(k - 1))] });
    raw.push({ kind: "upperGirdle", v: [S(k), Gm(k), Gh(k)] });
    raw.push({ kind: "upperGirdle", v: [S(k), Gh(k), Gm(wrap(k + 1))] });
    // Girdle band: two vertical quads per octant.
    raw.push({ kind: "girdle", v: [Gm(k), Gh(k), Gh2(k), Gm2(k)] });
    raw.push({ kind: "girdle", v: [Gh(k), Gm(wrap(k + 1)), Gm2(wrap(k + 1)), Gh2(k)] });
    raw.push({ kind: "lowerGirdle", v: [L(k), Gm2(k), Gh2(k)] });
    raw.push({ kind: "lowerGirdle", v: [L(k), Gh2(k), Gm2(wrap(k + 1))] });
    raw.push({ kind: "main", v: [C, L(k), Gm2(k), L(wrap(k - 1))] });
  }

  // --- Orient, plane, triangulate -----------------------------------------
  const facets: Facet[] = [];
  const pos: number[] = [];
  const nor: number[] = [];
  const planes: number[] = [];

  for (const f of raw) {
    let v = f.v;
    let n = polygonNormal(v);
    const c = v.reduce<Vec3>((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]);
    // The origin is inside the stone, so an outward normal points the same way as the facet centroid.
    if (dot(n, c) < 0) {
      v = [...v].reverse();
      n = polygonNormal(v);
    }
    const d = dot(n, v[0]);
    facets.push({ kind: f.kind, v, n, d });
    planes.push(n[0], n[1], n[2], d);
    for (let i = 1; i < v.length - 1; i++) {
      for (const q of [v[0], v[i], v[i + 1]]) {
        pos.push(q[0], q[1], q[2]);
        nor.push(n[0], n[1], n[2]);
      }
    }
  }

  return {
    facets,
    positions: new Float32Array(pos),
    normals: new Float32Array(nor),
    planes: new Float32Array(planes),
    vertexCount: pos.length / 3,
    radius: Math.hypot(1, Math.max(yTable, -yCulet)),
  };
}

/** Largest violation of the "every vertex is behind every plane" convexity test. Should be ≈ 0. */
export function convexityError(g: BrilliantGeometry): number {
  let worst = 0;
  for (const f of g.facets) {
    for (const other of g.facets) {
      for (const v of other.v) {
        worst = Math.max(worst, dot(f.n, v) - f.d);
      }
    }
  }
  return worst;
}

/** Largest out-of-plane distance of any facet vertex. Should be ≈ 0. */
export function planarityError(g: BrilliantGeometry): number {
  let worst = 0;
  for (const f of g.facets) for (const v of f.v) worst = Math.max(worst, Math.abs(dot(f.n, sub(v, f.v[0]))));
  return worst;
}
