import type { SlotTone } from "@/data/images";

/**
 * FacetField — deterministic, art-directed abstract gem surface used wherever
 * a photograph has not been supplied yet (and as the signature backdrop for
 * dark cinematic sections). Pure SVG, server-renderable, no JS.
 */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Palette {
  bg: [string, string];
  lit: string;
  cool: string;
  shade: string;
  litMax: number;
  shadeMax: number;
  edge: string;
}

const palettes: Record<SlotTone, Palette> = {
  dark: {
    bg: ["#14110e", "#050404"],
    lit: "#d8c8a4",
    cool: "#cfd8de",
    shade: "#000000",
    litMax: 0.5,
    shadeMax: 0.45,
    edge: "rgba(255,255,255,0.05)",
  },
  light: {
    bg: ["#f4efe6", "#e1d9c9"],
    lit: "#f6f3ec",
    cool: "#eef2f4",
    shade: "#3a342b",
    litMax: 0.85,
    shadeMax: 0.16,
    edge: "rgba(42,39,35,0.06)",
  },
  warm: {
    bg: ["#e9dec8", "#cdbd9f"],
    lit: "#fff6e2",
    cool: "#f6f4ee",
    shade: "#4a3d27",
    litMax: 0.75,
    shadeMax: 0.22,
    edge: "rgba(74,61,39,0.08)",
  },
};

interface Tri {
  d: string;
  fill: string;
  opacity: number;
  glint: boolean;
  delay: number;
}

function build(seed: number, tone: SlotTone, rings: number, segments: number): Tri[] {
  const rnd = mulberry32(seed);
  const p = palettes[tone];
  const cx = 50 + (rnd() - 0.5) * 24;
  const cy = 50 + (rnd() - 0.5) * 24;
  const phase = rnd() * Math.PI * 2;
  const radii = [0, 9, 22, 38, 58, 92];
  const pts: [number, number][][] = [[[cx, cy]]];
  for (let k = 1; k <= rings; k++) {
    const ring: [number, number][] = [];
    for (let i = 0; i < segments; i++) {
      const ang = ((i + (k % 2 ? 0.5 : 0) + (rnd() - 0.5) * 0.22) / segments) * Math.PI * 2;
      const r = radii[k] * (1 + (rnd() - 0.5) * 0.1);
      ring.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }
    pts.push(ring);
  }

  const tris: Tri[] = [];
  const push = (a: [number, number], b: [number, number], c: [number, number], k: number) => {
    const mx = (a[0] + b[0] + c[0]) / 3;
    const my = (a[1] + b[1] + c[1]) / 3;
    const theta = Math.atan2(my - cy, mx - cx);
    const wave = 0.5 + 0.5 * Math.sin(theta * 3 + phase + k * 1.1);
    const n = rnd();
    const l = Math.pow(wave * 0.75 + n * 0.25, 2.2);
    const bright = l > 0.5;
    const cool = n > 0.82;
    const fill = bright ? (cool ? p.cool : p.lit) : p.shade;
    const opacity = bright ? l * p.litMax : (1 - l) * p.shadeMax * (0.4 + n * 0.6);
    const f = (v: number) => v.toFixed(2);
    tris.push({
      d: `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}L${f(c[0])} ${f(c[1])}Z`,
      fill,
      // Rounded: Math.pow / trig differ in the last ulp between Node and the
      // browser, which otherwise triggers hydration mismatches on the SVG attrs.
      opacity: Math.round(Math.min(opacity, 0.95) * 1000) / 1000,
      glint: bright && n > 0.45,
      delay: Math.round(-((theta + Math.PI) / (Math.PI * 2)) * 14 * 100) / 100,
    });
  };

  // centre fan
  for (let i = 0; i < segments; i++) {
    push(pts[0][0], pts[1][i], pts[1][(i + 1) % segments], 0);
  }
  for (let k = 1; k < rings; k++) {
    const inner = pts[k];
    const outer = pts[k + 1];
    for (let i = 0; i < segments; i++) {
      const i2 = (i + 1) % segments;
      // rings are staggered by half a step, so each quad splits into two triangles
      if (k % 2) {
        push(inner[i], inner[i2], outer[i2], k);
        push(inner[i], outer[i2], outer[i], k);
        push(inner[i2], outer[i2], outer[(i2 + 1) % segments], k);
      } else {
        push(inner[i], inner[i2], outer[i], k);
        push(inner[i2], outer[(i + 1) % segments], outer[i], k);
      }
    }
  }
  return tris;
}

export function FacetField({
  seed,
  tone,
  animated = false,
  gain = 1,
  className,
  rings = 5,
  segments = 12,
}: {
  seed: number;
  tone: SlotTone;
  animated?: boolean;
  /** Multiplies facet opacity. The closing section's lantern uses a brighter copy of the same field. */
  gain?: number;
  className?: string;
  rings?: number;
  segments?: number;
}) {
  const p = palettes[tone];
  const tris = build(seed, tone, rings, segments);
  const gid = `ff-${tone}-${seed}`;
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={gid} cx="50%" cy="45%" r="75%">
          <stop offset="0%" stopColor={p.bg[0]} />
          <stop offset="100%" stopColor={p.bg[1]} />
        </radialGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${gid})`} />
      <g stroke={p.edge} strokeWidth="0.12" strokeLinejoin="round">
        {tris.map((t, i) => (
          <path
            key={i}
            d={t.d}
            fill={t.fill}
            fillOpacity={Math.round(Math.min(t.opacity * gain, gain === 1 ? 0.95 : 0.98) * 1000) / 1000}
            className={animated && t.glint ? "facet" : undefined}
            style={
              animated && t.glint
                ? ({
                    "--facet-delay": `${t.delay.toFixed(2)}s`,
                    "--facet-lo": (t.opacity * 0.35).toFixed(2),
                    "--facet-hi": Math.min(t.opacity * 1.6, 0.95).toFixed(2),
                  } as React.CSSProperties)
                : undefined
            }
          />
        ))}
      </g>
    </svg>
  );
}
