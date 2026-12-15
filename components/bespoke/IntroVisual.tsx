"use client";

import { useEffect, useRef, useState } from "react";
import { m, useInView, useReducedMotion } from "framer-motion";
import { getImageSlot } from "@/data/images";
import type { Locale } from "@/lib/i18n";
import { ImageSlot } from "@/components/ui/ImageSlot";

/**
 * The bespoke-introduction stage: one photograph per piece, each carrying the
 * site's drawing language as a live overlay — a viewfinder that closes onto the
 * piece, hairline traces and dimension bars, the prongs marked one after
 * another, callout leaders, a single light pass over the metal and glints that
 * travel across the stones. Same family as the Journey visuals (StoryVisuals),
 * so the whole page reads as one film.
 *
 * Geometry note: every overlay is an SVG in an 819 × 1024 box, sliced exactly
 * like the 4:5 photograph's `object-cover`. The coordinates below were measured
 * on the delivered masters in public/images/intro — if a photograph is
 * replaced, re-check its entry in `SPECS`.
 */

type Rect = readonly [number, number, number, number];
type Pt = readonly [number, number];

interface Glint {
  x: number;
  y: number;
  s: number;
  /** Seconds after the drawing has settled. */
  delay: number;
}

interface Spec {
  /** Ground of the photograph: decides stroke colour and blend of the light pass. */
  tone: "dark" | "light" | "warm";
  /** The viewfinder starts here … */
  outer: Rect;
  /** … and closes onto this. */
  frame: Rect;
  cross?: Pt;
  /** Extra viewfinder on a second subject (drawn after the first). */
  frame2?: Rect;
  ellipses?: { cx: number; cy: number; rx: number; ry: number; o?: number }[];
  /** Prong / contact marks, drawn one after another. */
  marks?: { pts: readonly Pt[]; r: number };
  /** Horizontal bars [x0, x1, y] and vertical bars [x, y0, y1] — no values, nothing is specified. */
  hBars?: readonly (readonly [number, number, number])[];
  vBars?: readonly (readonly [number, number, number])[];
  leaders?: readonly { y: number; x0: number; x1: number }[];
  /** Dashed construction guides. */
  guides?: readonly string[];
  /** A solid hairline linking subjects (original piece). */
  links?: readonly string[];
  /** Circle outlines drawn around loose stones. */
  rings?: { pts: readonly Pt[]; r: number };
  glints: readonly Glint[];
}

const W = 819;
const H = 1024;
const EASE = [0.5, 0, 0.2, 1] as const;
/** Global tempo of the drawing sequence — lower is faster (chapters switch on hover). */
const K = 0.35;

const STROKE = { dark: "#d8c8a4", light: "#7a6338", warm: "#5c4727" } as const;

const SPECS: Record<string, Spec> = {
  engagement: {
    tone: "light",
    outer: [60, 70, 759, 954],
    frame: [330, 322, 522, 506],
    cross: [426, 410],
    ellipses: [{ cx: 426, cy: 410, rx: 74, ry: 70, o: 0.55 }],
    marks: { pts: [[365, 358], [463, 352], [388, 455], [494, 440]], r: 12 },
    hBars: [[355, 497, 304]],
    vBars: [[262, 345, 760]],
    leaders: [
      { y: 392, x0: 508, x1: 700 },
      { y: 452, x0: 484, x1: 672 },
      { y: 640, x0: 478, x1: 650 },
    ],
    glints: [
      { x: 404, y: 392, s: 32, delay: 0 },
      { x: 470, y: 436, s: 20, delay: 1.4 },
      { x: 462, y: 594, s: 18, delay: 2.6 },
      { x: 365, y: 358, s: 14, delay: 3.4 },
    ],
  },
  wedding: {
    tone: "warm",
    outer: [60, 70, 759, 954],
    frame: [165, 292, 655, 728],
    cross: [480, 428],
    hBars: [[183, 636, 772]],
    leaders: [
      { y: 566, x0: 190, x1: 64 },
      { y: 560, x0: 634, x1: 752 },
    ],
    guides: ["M408 300 V760"],
    glints: [
      { x: 420, y: 338, s: 28, delay: 0 },
      { x: 446, y: 402, s: 20, delay: 1.5 },
      { x: 300, y: 470, s: 22, delay: 2.8 },
      { x: 598, y: 566, s: 14, delay: 3.8 },
    ],
  },
  diamond: {
    tone: "dark",
    outer: [60, 70, 759, 954],
    frame: [266, 360, 556, 710],
    cross: [411, 535],
    ellipses: [
      { cx: 411, cy: 535, rx: 122, ry: 155, o: 0.7 },
      { cx: 411, cy: 535, rx: 80, ry: 118, o: 0.45 },
    ],
    marks: { pts: [[352, 453], [472, 452], [350, 620], [473, 620]], r: 11 },
    hBars: [[290, 532, 340]],
    vBars: [[246, 380, 690]],
    leaders: [
      { y: 432, x0: 522, x1: 704 },
      { y: 535, x0: 538, x1: 726 },
      { y: 646, x0: 520, x1: 692 },
    ],
    glints: [
      { x: 385, y: 470, s: 36, delay: 0 },
      { x: 446, y: 588, s: 26, delay: 1.5 },
      { x: 502, y: 440, s: 18, delay: 2.6 },
      { x: 322, y: 534, s: 15, delay: 3.6 },
    ],
  },
  necklace: {
    tone: "light",
    outer: [60, 70, 759, 954],
    frame: [392, 582, 548, 828],
    cross: [470, 735],
    marks: { pts: [[437, 787], [517, 772], [452, 655]], r: 10 },
    hBars: [[418, 522, 850]],
    vBars: [[590, 585, 805]],
    leaders: [
      { y: 612, x0: 454, x1: 700 },
      { y: 712, x0: 520, x1: 720 },
    ],
    glints: [
      { x: 462, y: 712, s: 32, delay: 0 },
      { x: 486, y: 776, s: 22, delay: 1.4 },
      { x: 320, y: 326, s: 18, delay: 2.6 },
      { x: 228, y: 346, s: 14, delay: 3.4 },
    ],
  },
  bracelet: {
    tone: "warm",
    outer: [40, 60, 779, 960],
    frame: [372, 204, 578, 352],
    cross: [478, 278],
    rings: { pts: [[145, 695], [235, 683], [322, 668]], r: 46 },
    hBars: [[145, 322, 772]],
    leaders: [
      { y: 258, x0: 562, x1: 734 },
      { y: 314, x0: 552, x1: 704 },
    ],
    guides: ["M-10 710 C100 702 200 692 322 668 S488 626 560 600 S700 524 736 482 S764 432 748 400"],
    glints: [
      { x: 50, y: 705, s: 22, delay: 0 },
      { x: 145, y: 695, s: 24, delay: 0.3 },
      { x: 235, y: 683, s: 24, delay: 0.6 },
      { x: 322, y: 668, s: 26, delay: 0.9 },
      { x: 405, y: 648, s: 24, delay: 1.2 },
      { x: 488, y: 627, s: 24, delay: 1.5 },
      { x: 560, y: 600, s: 22, delay: 1.8 },
      { x: 628, y: 570, s: 20, delay: 2.1 },
      { x: 682, y: 536, s: 18, delay: 2.4 },
      { x: 722, y: 497, s: 16, delay: 2.7 },
    ],
  },
  earrings: {
    tone: "light",
    outer: [60, 70, 759, 954],
    frame: [212, 232, 612, 744],
    rings: { pts: [[307, 322], [515, 322]], r: 64 },
    hBars: [
      [247, 367, 214],
      [455, 575, 214],
    ],
    vBars: [[190, 258, 722]],
    leaders: [
      { y: 600, x0: 226, x1: 84 },
      { y: 600, x0: 594, x1: 736 },
    ],
    guides: ["M411 130 V900"],
    glints: [
      { x: 305, y: 632, s: 30, delay: 0 },
      { x: 517, y: 632, s: 30, delay: 0 },
      { x: 307, y: 322, s: 24, delay: 1.6 },
      { x: 515, y: 322, s: 24, delay: 1.6 },
      { x: 270, y: 560, s: 16, delay: 3 },
      { x: 482, y: 560, s: 16, delay: 3 },
    ],
  },
  original: {
    tone: "dark",
    outer: [40, 50, 779, 974],
    frame: [84, 434, 520, 670],
    cross: [453, 612],
    frame2: [478, 226, 782, 494],
    rings: { pts: [[453, 612]], r: 54 },
    links: ["M600 408 C 540 482 420 522 342 548", "M322 590 C 364 616 398 622 404 616"],
    marks: { pts: [[632, 372], [300, 552]], r: 7 },
    glints: [
      { x: 438, y: 598, s: 32, delay: 0 },
      { x: 472, y: 632, s: 20, delay: 1.6 },
      { x: 268, y: 524, s: 15, delay: 2.8 },
      { x: 338, y: 518, s: 13, delay: 3.6 },
    ],
  },
};

/** Corner-bracket path; identical command structure for every rect so framer can tween `d`. */
function brackets(x0: number, y0: number, x1: number, y1: number, l = 30) {
  return (
    `M${x0} ${y0 + l} V${y0} H${x0 + l} ` +
    `M${x1 - l} ${y0} H${x1} V${y0 + l} ` +
    `M${x1} ${y1 - l} V${y1} H${x1 - l} ` +
    `M${x0 + l} ${y1} H${x0} V${y1 - l}`
  );
}

const CORNER_MARKS = (() => {
  const i = 42;
  const l = 50;
  return (
    `M${i} ${i} H${i + l} M${i} ${i} V${i + l} ` +
    `M${W - i} ${i} H${W - i - l} M${W - i} ${i} V${i + l} ` +
    `M${i} ${H - i} H${i + l} M${i} ${H - i} V${H - i - l} ` +
    `M${W - i} ${H - i} H${W - i - l} M${W - i} ${H - i} V${H - i - l}`
  );
})();

const glintPath = (x: number, y: number, s: number) =>
  `M${x} ${y - s} V${y + s} M${x - s} ${y} H${x + s} M${x - s * 0.55} ${y - s * 0.55} L${x + s * 0.55} ${y + s * 0.55} M${x + s * 0.55} ${y - s * 0.55} L${x - s * 0.55} ${y + s * 0.55}`;

const SETTLE = 3.4 * K;
/** Moment (s) the drawing is done and the glints take over. */
const GLINT_START = 3.6 * K;

function IntroOverlay({
  kind,
  spec,
  locale,
  sizes,
  loading,
  fetchPriority,
  compact,
}: {
  kind: string;
  spec: Spec;
  locale: Locale;
  sizes: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
  compact?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-10% 0px -10% 0px" });
  // Read the preference only after mount. The server and the first client
  // render must agree, or the overlay hydrates into the error screen.
  const reducePref = useReducedMotion() ?? false;
  const [settled, setSettled] = useState(false);
  useEffect(() => setSettled(true), []);
  const reduce = settled && reducePref;
  const on = reduce ? true : inView;
  const dark = spec.tone === "dark";
  const stroke = STROKE[spec.tone];
  const [fx0, fy0, fx1, fy1] = spec.frame;
  const [ox0, oy0, ox1, oy1] = spec.outer;

  const draw = (delay: number, duration = 1.4) => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: on ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
    transition: reduce ? { duration: 0 } : { duration: duration * K, delay: on ? delay * K : 0, ease: EASE },
  });
  const fade = (delay: number) => ({
    initial: { opacity: 0 },
    animate: { opacity: on ? 1 : 0 },
    transition: reduce ? { duration: 0 } : { duration: 1.2 * K, delay: on ? delay * K : 0 },
  });

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden" data-intro-visual={kind}>
      <m.div
        className="absolute inset-0"
        initial={false}
        animate={{ scale: on || reduce ? 1 : 1.06 }}
        transition={reduce ? { duration: 0 } : { duration: on ? SETTLE : 0.4, ease: [0.2, 0.6, 0.2, 1] }}
      >
        <ImageSlot
          slot={`intro.${kind}`}
          locale={locale}
          sizes={sizes}
          showBrief={false}
          loading={loading}
          fetchPriority={fetchPriority}
          compact={compact}
        />

        {/* one pass of light across the metal, then a long rest */}
        {!reduce ? (
          <m.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(104deg, transparent 36%, rgba(255,255,255,${dark ? 0.2 : 0.5}) 50%, transparent 64%)`,
              mixBlendMode: dark ? "screen" : "soft-light",
            }}
            initial={{ x: "-115%" }}
            animate={on ? { x: ["-115%", "115%"] } : { x: "-115%" }}
            transition={{ duration: 2.8, delay: on ? 1.2 * K : 0, ease: "easeInOut", repeat: on ? Infinity : 0, repeatDelay: 7.5 }}
          />
        ) : null}

        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <filter id={`glow-${kind}`} x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="2.4" />
            </filter>
            <radialGradient id={`halo-${kind}`}>
              <stop offset="0" stopColor="#fff" stopOpacity={dark ? 0.55 : 0.85} />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>

          <g fill="none" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
            {/* viewfinder: closes from the whole frame onto the piece */}
            <m.path
              d={brackets(ox0, oy0, ox1, oy1, 34)}
              strokeOpacity={0.9}
              initial={{ d: brackets(ox0, oy0, ox1, oy1, 34), opacity: 0 }}
              animate={
                reduce || on
                  ? { d: brackets(fx0, fy0, fx1, fy1), opacity: 1 }
                  : { d: brackets(ox0, oy0, ox1, oy1, 34), opacity: 0 }
              }
              transition={reduce ? { duration: 0 } : { duration: on ? 2.6 * K : 0.3, delay: on ? 0.4 * K : 0, ease: [0.65, 0, 0.2, 1] }}
            />

            {spec.frame2 ? (
              <m.path
                d={brackets(...spec.frame2)}
                stroke={STROKE.light}
                strokeOpacity={0.95}
                {...draw(2.6, 1.4)}
              />
            ) : null}

            {/* construction guides */}
            {spec.guides?.map((d, i) => (
              <m.path key={d} d={d} strokeDasharray="3 12" strokeOpacity={0.55} {...fade(1.0 + i * 0.2)} />
            ))}

            {/* traces */}
            {spec.ellipses?.map((e, i) => (
              <m.ellipse key={i} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} strokeOpacity={e.o ?? 0.6} {...draw(1.4 + i * 0.3, 1.9)} />
            ))}
            {spec.rings?.pts.map(([x, y], i) => (
              <m.circle key={`${x}-${y}`} cx={x} cy={y} r={spec.rings!.r} strokeOpacity={0.6} {...draw(1.6 + i * 0.35, 1.6)} />
            ))}

            {/* dimension bars — no values */}
            {spec.hBars?.map(([x0, x1, y], i) => (
              <m.path key={`h${i}`} d={`M${x0} ${y} H${x1} M${x0} ${y - 9} V${y + 9} M${x1} ${y - 9} V${y + 9}`} strokeOpacity={0.75} {...draw(2.0 + i * 0.15, 1.2)} />
            ))}
            {spec.vBars?.map(([x, y0, y1], i) => (
              <m.path key={`v${i}`} d={`M${x} ${y0} V${y1} M${x - 9} ${y0} H${x + 9} M${x - 9} ${y1} H${x + 9}`} strokeOpacity={0.75} {...draw(2.2 + i * 0.15, 1.3)} />
            ))}

            {/* links between subjects */}
            {spec.links?.map((d, i) => (
              <m.path key={d} d={d} strokeOpacity={0.7} strokeDasharray="1 9" {...fade(3.0 + i * 0.4)} />
            ))}

            {/* prongs / contact points, marked one after another */}
            {spec.marks?.pts.map(([x, y], i) => (
              <m.circle key={`m${x}-${y}`} cx={x} cy={y} r={spec.marks!.r} strokeOpacity={0.95} {...draw(2.8 + i * 0.45, 0.7)} />
            ))}

            {/* crosshair */}
            {spec.cross ? (
              <m.path
                d={`M${spec.cross[0] - 28} ${spec.cross[1]} H${spec.cross[0] - 12} M${spec.cross[0] + 12} ${spec.cross[1]} H${spec.cross[0] + 28} M${spec.cross[0]} ${spec.cross[1] - 28} V${spec.cross[1] - 12} M${spec.cross[0]} ${spec.cross[1] + 12} V${spec.cross[1] + 28}`}
                strokeOpacity={0.9}
                {...draw(2.6, 0.9)}
              />
            ) : null}

            {/* callout leaders */}
            {spec.leaders?.map((l, i) => {
              return (
                <g key={`l${l.y}-${l.x0}`}>
                  <m.path d={`M${l.x0} ${l.y} H${l.x1} M${l.x1} ${l.y - 8} V${l.y + 8}`} strokeOpacity={0.7} {...draw(3.0 + i * 0.25, 1.3)} />
                  <m.circle
                    cx={l.x0}
                    cy={l.y}
                    r={3.6}
                    fill={stroke}
                    stroke="none"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: on ? 1 : 0 }}
                    transition={reduce ? { duration: 0 } : { duration: 0.6 * K, delay: on ? (3.0 + i * 0.25) * K : 0 }}
                  />
                </g>
              );
            })}

            {/* frame marks, as in the other chapters */}
            <m.path d={CORNER_MARKS} strokeOpacity={0.5} {...draw(1.2, 1.4)} />
          </g>

          {/* glints travelling across the stones */}
          {!reduce
            ? spec.glints.map((g, i) => (
                <m.g
                  key={i}
                  style={{ transformOrigin: `${g.x}px ${g.y}px`, transformBox: "view-box" }}
                  initial={{ opacity: 0, scale: 0.3, rotate: -24 }}
                  animate={on ? { opacity: [0, 1, 0], scale: [0.3, 1, 0.55], rotate: [-24, 0, 22] } : { opacity: 0 }}
                  transition={{
                    duration: 1.9,
                    delay: on ? GLINT_START + g.delay : 0,
                    ease: "easeInOut",
                    repeat: on ? Infinity : 0,
                    repeatDelay: 5.6 + (i % 3) * 0.8,
                  }}
                >
                  <circle cx={g.x} cy={g.y} r={g.s * 1.1} fill={`url(#halo-${kind})`} />
                  {!dark ? (
                    <path
                      d={glintPath(g.x, g.y, g.s)}
                      fill="none"
                      stroke="#6b5530"
                      strokeOpacity={0.35}
                      strokeWidth={3.2}
                      strokeLinecap="round"
                      filter={`url(#glow-${kind})`}
                    />
                  ) : null}
                  <path d={glintPath(g.x, g.y, g.s)} fill="none" stroke="#ffffff" strokeWidth={dark ? 1.8 : 2} strokeLinecap="round" />
                </m.g>
              ))
            : null}
        </svg>
      </m.div>
    </div>
  );
}

/**
 * Stage visual for one bespoke piece kind. Falls back to the plain slot when
 * there is no photograph or no measured overlay for the kind.
 */
export function IntroVisual({
  kind,
  locale,
  sizes,
  loading,
  fetchPriority,
  compact = true,
}: {
  kind: string;
  locale: Locale;
  sizes: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
  /** Keep the desktop crop. The portrait accordion passes false so the 4:5 master is shown whole. */
  compact?: boolean;
}) {
  const spec = SPECS[kind];
  if (!spec || !getImageSlot(`intro.${kind}`).src) {
    return (
      <ImageSlot
        slot={`intro.${kind}`}
        locale={locale}
        sizes={sizes}
        loading={loading}
        fetchPriority={fetchPriority}
        compact={compact}
      />
    );
  }
  return (
    <IntroOverlay
      kind={kind}
      spec={spec}
      locale={locale}
      sizes={sizes}
      loading={loading}
      fetchPriority={fetchPriority}
      compact={compact}
    />
  );
}
