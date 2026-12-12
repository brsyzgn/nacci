"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { buildBrilliant } from "./diamond/geometry";

/**
 * The hero's geometry, carried down the page: a round brilliant from above and
 * in section, drawn in hairlines from the very same facet model that the hero
 * stone is built from (diamond/geometry.ts) — so it can never drift from it.
 *
 * GENERIC terminology only (table, crown, girdle, pavilion, culet) — it does
 * not describe the Leonardo da Vinci Cut. Lines draw themselves once, when the
 * diagram scrolls into view.
 */
const geo = buildBrilliant();
const K = 205; // viewBox units per girdle radius
const CX = 290;
const TOP_CY = 250;
const f = (n: number) => n.toFixed(1);

// --- plan view: unique crown / girdle edges, projected onto the table plane ---
const plan = (x: number, z: number): [number, number] => [CX + x * K, TOP_CY + z * K];
const edgeSet = new Map<string, string>();
const hidden = new Map<string, string>();
for (const facet of geo.facets) {
  const target = facet.kind === "main" || facet.kind === "lowerGirdle" ? hidden : edgeSet;
  for (let i = 0; i < facet.v.length; i++) {
    const a = facet.v[i];
    const b = facet.v[(i + 1) % facet.v.length];
    const [ax, ay] = plan(a[0], a[2]);
    const [bx, by] = plan(b[0], b[2]);
    const key = [`${f(ax)},${f(ay)}`, `${f(bx)},${f(by)}`].sort().join("|");
    if (!target.has(key)) target.set(key, `M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}`);
  }
}
const crownPath = [...edgeSet.values()].join("");
const pavilionPath = [...hidden.entries()].filter(([k]) => !edgeSet.has(k)).map(([, d]) => d).join("");

// --- section ---
const gh = geo.facets.find((fa) => fa.kind === "girdle")!.v.reduce((m, v) => Math.max(m, v[1]), 0);
const yTable = Math.max(...geo.facets[0].v.map((v) => v[1]));
const yCulet = Math.min(...geo.facets.flatMap((fa) => fa.v.map((v) => v[1])));
const tableR = Math.hypot(geo.facets[0].v[0][0], geo.facets[0].v[0][2]) * Math.cos(Math.PI / 8);
const GY = 590; // girdle line
const sec = (x: number, y: number): [number, number] => [CX + x * K, GY - y * K];
const section = (() => {
  const p = [sec(-tableR, yTable), sec(tableR, yTable), sec(1, gh), sec(1, -gh), sec(0, yCulet), sec(-1, -gh), sec(-1, gh)];
  return `M${p.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;
})();
const girdleTop = sec(1, gh);
const girdleBot = sec(1, -gh);
const tableL = sec(-tableR, yTable);
const tableRt = sec(tableR, yTable);
const culet = sec(0, yCulet);
const PHI = (1 + Math.sqrt(5)) / 2;

const circ = (cx: number, cy: number, r: number) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;

function D({ d, delay, cls = "leo-ln-1", dur }: { d: string; delay: number; cls?: string; dur?: number }) {
  return (
    <path
      d={d}
      pathLength={1}
      className={`leo-ln leo-draw ${cls}`}
      style={{ "--d": `${delay}s`, ...(dur ? { "--t": `${dur}s` } : null) } as CSSProperties}
    />
  );
}

export interface StoryDiagramLabels {
  table: string;
  crown: string;
  girdle: string;
  pavilion: string;
  culet: string;
}

export function StoryDiagram({ label, labels, caption }: { label: string; labels: StoryDiagramLabels; caption: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("is-armed");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("is-in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const lab = (x: number, y: number, text: string, anchor: "start" | "end" = "start") => (
    <text x={x} y={y} textAnchor={anchor} className="leo-diagram-label">
      {text}
    </text>
  );

  return (
    <figure className="w-full">
      <div ref={ref} className="leo-diagram text-ink">
        <svg viewBox="0 0 700 810" role="img" aria-label={label} className="mx-auto block h-auto w-full max-w-[34rem] overflow-visible" fill="none">
          {/* plan: golden circle, girdle, crosshair */}
          <D d={circ(CX, TOP_CY, K)} delay={0.1} cls="leo-ln-1" dur={2.6} />
          <D d={circ(CX, TOP_CY, K * 1.18)} delay={0.3} cls="leo-ln-3" dur={2.4} />
          <D d={circ(CX, TOP_CY, K / PHI)} delay={0.5} cls="leo-ln-2" dur={2.2} />
          <D d={`M${CX - K * 1.3} ${TOP_CY}H${CX + K * 1.3}M${CX} ${TOP_CY - K * 1.3}V${TOP_CY + K * 1.3}`} delay={0.2} cls="leo-ln-3" dur={2.4} />
          <D d={pavilionPath} delay={0.9} cls="leo-ln-3" dur={2.2} />
          <D d={crownPath} delay={0.7} cls="leo-ln-1" dur={2.8} />

          {/* section */}
          <D d={`M${CX - K * 1.3} ${GY}H${CX + K * 1.3}`} delay={1.1} cls="leo-ln-3" dur={1.8} />
          <D d={`M${CX} ${f(tableL[1] - 26)}V${f(culet[1] + 26)}`} delay={1.1} cls="leo-ln-3" dur={1.8} />
          <D d={section} delay={1.2} cls="leo-ln-1" dur={2.6} />

          {/* leaders — generic terminology */}
          <D d={`M${f(tableRt[0])} ${f(tableRt[1])}h${f(1.42 * K - tableR * K)}`} delay={2.2} cls="leo-ln-2" dur={1} />
          {lab(tableRt[0] + (1.42 * K - tableR * K) + 10, tableRt[1] + 4, labels.table)}

          <D d={`M${f(sec(0.82, 0.16)[0])} ${f(sec(0.82, 0.16)[1])}h${f(1.42 * K - 0.82 * K)}`} delay={2.3} cls="leo-ln-2" dur={1} />
          {lab(sec(0.82, 0.16)[0] + (1.42 * K - 0.82 * K) + 10, sec(0.82, 0.16)[1] + 4, labels.crown)}

          <D d={`M${f(girdleTop[0])} ${f((girdleTop[1] + girdleBot[1]) / 2)}h${f(0.42 * K)}`} delay={2.4} cls="leo-ln-2" dur={1} />
          {lab(girdleTop[0] + 0.42 * K + 10, (girdleTop[1] + girdleBot[1]) / 2 + 4, labels.girdle)}

          <D d={`M${f(sec(0.5, -0.44)[0])} ${f(sec(0.5, -0.44)[1])}h${f(0.92 * K)}`} delay={2.5} cls="leo-ln-2" dur={1} />
          {lab(sec(0.5, -0.44)[0] + 0.92 * K + 10, sec(0.5, -0.44)[1] + 4, labels.pavilion)}

          <D d={`M${f(culet[0] + 6)} ${f(culet[1])}h${f(1.2 * K)}`} delay={2.6} cls="leo-ln-2" dur={1} />
          {lab(culet[0] + 6 + 1.2 * K + 10, culet[1] + 4, labels.culet)}
        </svg>
      </div>
      <figcaption className="mx-auto mt-8 max-w-[34rem] text-[0.8125rem] font-light italic leading-relaxed text-ink/60">{caption}</figcaption>
    </figure>
  );
}
