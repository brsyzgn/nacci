import type { CSSProperties } from "react";

/**
 * The drafting study behind the stone — pure SVG, resolution-independent.
 *
 * It is built on real golden-ratio geometry, not decoration:
 *  - circles step down by φ  (560 → 346 → 214 → 132)
 *  - a pentagon and pentagram are inscribed in the outer circle; the pentagram's
 *    inner pentagon has circumradius R/φ², i.e. it sits exactly on the third circle
 *  - the pentagram's sides are extended past the circle, as in a construction sheet
 *  - an octagon (the brilliant's eight-fold symmetry) is inscribed in the second circle
 *
 * The centre (800, 660) is the stone. The SVG is placed so that point lands on
 * the stage centre (see .leo-geo in globals.css).
 *
 * Each stroke has pathLength="1" and draws itself with a dash offset
 * (see .leo-draw). Without animation (reduced motion) it is simply drawn.
 */
const PHI = (1 + Math.sqrt(5)) / 2;
const CX = 800;
const CY = 660;
const R1 = 560;
const R2 = R1 / PHI; // ≈ 346
const R3 = R2 / PHI; // ≈ 214
const R4 = R3 / PHI; // ≈ 132

const f = (n: number) => n.toFixed(2);
const at = (deg: number, r: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
};
const poly = (pts: [number, number][], close = true) =>
  `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}${close ? "Z" : ""}`;

const pentagon = Array.from({ length: 5 }, (_, k) => at(-90 + 72 * k, R1));
const pentagram = [0, 2, 4, 1, 3].map((i) => pentagon[i]);
// Sides of the pentagram, extended beyond the circle.
const EXT = 0.62;
const extended = [0, 1, 2, 3, 4].map((i) => {
  const a = pentagon[i];
  const b = pentagon[(i + 2) % 5];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return poly(
    [
      [a[0] - dx * EXT, a[1] - dy * EXT],
      [b[0] + dx * EXT, b[1] + dy * EXT],
    ],
    false,
  );
});
const octagonOuter = Array.from({ length: 8 }, (_, k) => at(45 * k, R2));
const octagonInner = Array.from({ length: 8 }, (_, k) => at(22.5 + 45 * k, R3));
const spokes = Array.from({ length: 16 }, (_, k) => {
  const [x1, y1] = at(22.5 * k, R3);
  const [x2, y2] = at(22.5 * k, R2);
  return `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
});

interface DrawProps {
  d: string;
  delay: number;
  dur?: number;
  className: string;
}

/** The drawing is choreographed in seconds below; this scales the whole sequence so the sheet is complete in ~2 s. */
const DRAW_PACE = 0.5;

function Draw({ d, delay, dur = 2.2, className }: DrawProps) {
  return (
    <path
      d={d}
      pathLength={1}
      className={`leo-draw ${className}`}
      style={{ "--d": `${(delay * DRAW_PACE).toFixed(2)}s`, "--t": `${(dur * DRAW_PACE).toFixed(2)}s` } as CSSProperties}
    />
  );
}

const circle = (r: number) => `M${CX - r} ${CY}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

export function GeometricConstruction({ proportionLabel }: { proportionLabel: string }) {
  return (
    <svg
      viewBox="0 0 1600 1000"
      className="leo-geo-svg"
      aria-hidden="true"
      focusable="false"
      fill="none"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        {/* The long axes dissolve at their ends rather than ending in a hard stop. */}
        <linearGradient id="leo-fade-h" gradientUnits="userSpaceOnUse" x1="-500" y1="0" x2="2100" y2="0">
          <stop offset="0" stopColor="rgb(210,205,195)" stopOpacity="0" />
          <stop offset="0.3" stopColor="rgb(210,205,195)" stopOpacity="0.2" />
          <stop offset="0.7" stopColor="rgb(210,205,195)" stopOpacity="0.2" />
          <stop offset="1" stopColor="rgb(210,205,195)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="leo-fade-v" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="1300">
          <stop offset="0" stopColor="rgb(210,205,195)" stopOpacity="0" />
          <stop offset="0.3" stopColor="rgb(210,205,195)" stopOpacity="0.18" />
          <stop offset="0.75" stopColor="rgb(210,205,195)" stopOpacity="0.18" />
          <stop offset="1" stopColor="rgb(210,205,195)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Long axes */}
      <Draw d={`M-500 ${CY}H2100`} delay={0.45} dur={2.6} className="leo-ln leo-ln-axis-h" />
      <Draw d={`M${CX} -300V1300`} delay={0.55} dur={2.6} className="leo-ln leo-ln-axis-v" />

      {/* Golden circles */}
      <Draw d={circle(R1)} delay={0.55} dur={2.5} className="leo-ln leo-ln-1" />
      <Draw d={circle(R2)} delay={0.8} dur={2.3} className="leo-ln leo-ln-2" />
      <Draw d={circle(R3)} delay={1.05} dur={2.1} className="leo-ln leo-ln-2" />
      <Draw d={circle(R4)} delay={1.25} dur={1.9} className="leo-ln leo-ln-3" />

      {/* Pentagon, pentagram, and the pentagram's sides run on past the circle */}
      <Draw d={poly(pentagon)} delay={0.9} dur={2.3} className="leo-ln leo-ln-1" />
      <Draw d={poly(pentagram)} delay={1.1} dur={2.5} className="leo-ln leo-ln-1" />
      {extended.map((d, i) => (
        <Draw key={i} d={d} delay={1.35 + i * 0.05} dur={2.2} className="leo-ln leo-ln-far" />
      ))}

      {/* Eight-fold symmetry of the brilliant */}
      <Draw d={poly(octagonOuter)} delay={1.5} dur={1.9} className="leo-ln leo-ln-2" />
      <Draw d={poly(octagonInner)} delay={1.65} dur={1.8} className="leo-ln leo-ln-2" />
      {spokes.map((d, i) => (
        <Draw key={i} d={d} delay={1.9 + (i % 4) * 0.04} dur={1.1} className="leo-ln leo-ln-3" />
      ))}

      {/* Proportion ticks on the horizontal axis: 1 · φ⁻¹ · φ⁻² */}
      <g className="leo-ticks">
        {[R1, R2, R3].map((r, i) => (
          <g key={r}>
            <path d={`M${f(CX + r)} ${CY - 9}V${CY + 9}M${f(CX - r)} ${CY - 9}V${CY + 9}`} className="leo-ln leo-ln-1" />
            <text x={CX + r + 10} y={CY + 22} className="leo-label">
              {["1", "φ⁻¹", "φ⁻²"][i]}
            </text>
          </g>
        ))}
        <path
          d={`M${f(CX + R1 * Math.cos(-0.62))} ${f(CY + R1 * Math.sin(-0.62))}l46 -34h160`}
          className="leo-ln leo-ln-1"
        />
        <text x={CX + R1 * Math.cos(-0.62) + 56} y={CY + R1 * Math.sin(-0.62) - 42} className="leo-label leo-label-wide">
          {proportionLabel}
        </text>
      </g>
    </svg>
  );
}
