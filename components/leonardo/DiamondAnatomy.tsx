"use client";

import { useState } from "react";
import clsx from "clsx";
import { AnimatePresence, m } from "framer-motion";
import type { Dictionary } from "@/content/en";

type PartId = "table" | "crown" | "girdle" | "pavilion" | "culet";

/** Side-profile polygons of a generic round brilliant (schematic, not the Leonardo da Vinci Cut). */
const shapes: Record<PartId, string> = {
  table: "140,64 260,64 260,74 140,74",
  crown: "140,74 260,74 340,140 60,140",
  girdle: "60,140 340,140 340,154 60,154",
  pavilion: "60,154 340,154 209,314 191,314",
  culet: "191,314 209,314 200,334",
};

const crownLines = "M140 74 L105 140 M170 74 L145 140 M200 74 L200 140 M230 74 L255 140 M260 74 L295 140";
const pavLines = "M60 154 L191 314 M110 154 L196 322 M160 154 L200 334 M240 154 L200 334 M290 154 L204 322 M340 154 L209 314";

// Schematic light paths (entering the table, reflecting inside, returning through the crown).
const rays: { d: string; colour: string }[] = [
  { d: "M118 6 L172 74 L120 218 L296 214 L283 92 L334 20", colour: "#f2ede2" },
  { d: "M150 6 L196 74 L148 234 L270 226 L262 104 L316 30", colour: "#d8c8a4" },
];

export function DiamondAnatomy({ dict }: { dict: Dictionary }) {
  const a = dict.leonardo.anatomy;
  const [tab, setTab] = useState<"anatomy" | "light">("anatomy");
  const [selected, setSelected] = useState<PartId>("crown");
  const part = a.parts.find((p) => p.id === selected) ?? a.parts[0];

  return (
    <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
      {/* Figure */}
      <div className="lg:col-span-7">
        <div className="relative mx-auto aspect-[10/9] w-full max-w-[44rem] border border-pearl/10 bg-night-soft/60">
          <svg viewBox="0 0 400 360" className="absolute inset-0 h-full w-full" role="img" aria-label={a.title}>
            <defs>
              <linearGradient id="gem-fill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f2ede2" stopOpacity="0.28" />
                <stop offset="1" stopColor="#d8c8a4" stopOpacity="0.06" />
              </linearGradient>
            </defs>

            <g strokeLinejoin="round">
              {(Object.keys(shapes) as PartId[]).map((id) => {
                const isSel = tab === "anatomy" && selected === id;
                return (
                  <polygon
                    key={id}
                    points={shapes[id]}
                    fill={isSel ? "#d8c8a4" : "url(#gem-fill)"}
                    fillOpacity={isSel ? 0.42 : 1}
                    stroke="#d8c8a4"
                    strokeOpacity={isSel ? 1 : 0.55}
                    strokeWidth={isSel ? 1.2 : 0.8}
                    className="cursor-pointer transition-[fill-opacity,stroke-opacity] duration-700"
                    onMouseEnter={() => tab === "anatomy" && setSelected(id)}
                    onClick={() => {
                      setTab("anatomy");
                      setSelected(id);
                    }}
                  />
                );
              })}
            </g>
            <g fill="none" stroke="#d8c8a4" strokeOpacity="0.28" strokeWidth="0.6" pointerEvents="none">
              <path d={crownLines} />
              <path d={pavLines} />
            </g>

            {tab === "light" ? (
              <g fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
                {rays.map((r) => (
                  <path key={r.d} d={r.d} stroke={r.colour} strokeOpacity="0.9" className="ray" />
                ))}
              </g>
            ) : null}

            {/* Labels */}
            {tab === "anatomy" ? (
              <g className="fill-pearl" fontSize="9" letterSpacing="2" pointerEvents="none">
                {[
                  { id: "table", x: 270, y: 52, text: a.parts[0].label, line: "M262 66 L268 54" },
                  { id: "crown", x: 346, y: 100, text: a.parts[1].label, line: "M318 108 L344 100" },
                  { id: "girdle", x: 346, y: 150, text: a.parts[2].label, line: "M340 147 L344 147" },
                  { id: "pavilion", x: 292, y: 262, text: a.parts[3].label, line: "M262 234 L290 258" },
                  { id: "culet", x: 220, y: 346, text: a.parts[4].label, line: "M206 332 L218 344" },
                ].map((l) => (
                  <g key={l.id} opacity={selected === l.id ? 1 : 0.45} className="transition-opacity duration-700">
                    <path d={l.line} stroke="#d8c8a4" strokeWidth="0.6" fill="none" />
                    <text x={l.x} y={l.y} textAnchor="start" style={{ textTransform: "uppercase" }}>
                      {l.text}
                    </text>
                  </g>
                ))}
              </g>
            ) : null}
          </svg>
        </div>
        <p className="mt-5 text-center text-xs font-light italic tracking-wide text-pearl/50">{a.notice}</p>
      </div>

      {/* Controls */}
      <div className="lg:col-span-5 lg:pl-6">
        <div role="tablist" aria-label={a.title} className="mb-10 flex gap-8">
          {(["anatomy", "light"] as const).map((id) => (
            <button
              key={id}
              role="tab"
              type="button"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls="anatomy-panel"
              onClick={() => setTab(id)}
              className={clsx(
                "label-caps relative pb-3 transition-colors duration-500",
                tab === id ? "text-pearl" : "text-pearl/45 hover:text-pearl/80",
              )}
            >
              {a.tabs[id]}
              <span
                aria-hidden="true"
                className={clsx(
                  "absolute inset-x-0 bottom-0 h-px origin-left bg-champagne-soft transition-transform duration-700 ease-luxe",
                  tab === id ? "scale-x-100" : "scale-x-0",
                )}
              />
            </button>
          ))}
        </div>

        <div id="anatomy-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} aria-live="polite">
          {tab === "anatomy" ? (
            <>
              <p className="label-caps mb-4 text-pearl/45">{a.select}</p>
              <ul className="hairline-b mb-10">
                {a.parts.map((p, i) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-pressed={selected === p.id}
                      onClick={() => setSelected(p.id as PartId)}
                      onMouseEnter={() => setSelected(p.id as PartId)}
                      className={clsx(
                        "hairline-t group flex w-full items-baseline gap-5 py-4 text-left transition-colors duration-500",
                        selected === p.id ? "text-pearl" : "text-pearl/50 hover:text-pearl/85",
                      )}
                    >
                      <span className="label-caps w-6 tabular-nums text-champagne-soft/80">{String(i + 1).padStart(2, "0")}</span>
                      <span className="font-serif text-2xl font-light">{p.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <AnimatePresence mode="wait">
                <m.p
                  key={part.id}
                  className="lead min-h-[4.5rem] max-w-sm text-pearl/75"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6, transition: { duration: 0.25 } }}
                  transition={{ duration: 0.7 }}
                >
                  {part.text}
                </m.p>
              </AnimatePresence>
            </>
          ) : (
            <m.p
              key="light"
              className="lead max-w-sm text-pearl/75"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              {a.lightCaption}
            </m.p>
          )}
        </div>
      </div>
    </div>
  );
}
