"use client";

import { useEffect, useId, useRef } from "react";
import { animate, m, useInView, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import type { Locale } from "@/lib/i18n";
import { ImageSlot } from "@/components/ui/ImageSlot";

/**
 * The two photographic moments of the transformation story — the reference and
 * the finished piece — animated in the SAME drawing language as RingDrawing
 * (champagne hairlines on dark, round caps, draw-on strokes, dimension ticks,
 * corner marks), so reference → sketch → CAD → piece reads as one film.
 *
 * Geometry note: each overlay is an SVG in a 400 × 500 box, sliced exactly like
 * the photograph's `object-cover` (both 4:5, centred). Its coordinates were
 * measured from the delivered masters — if a photograph is replaced, re-check
 * the `FOCUS` / `RING` constants below. The overlay lives INSIDE the element
 * that slowly settles (scale 1.05 → 1), so lines and photograph never drift.
 */

const CHAMPAGNE = "#d8c8a4";
const EASE = [0.5, 0, 0.2, 1] as const;

/** Corner-bracket path; identical command structure for every rect so framer can tween `d`. */
function brackets(x0: number, y0: number, x1: number, y1: number, l = 14) {
  return (
    `M${x0} ${y0 + l} V${y0} H${x0 + l} ` +
    `M${x1 - l} ${y0} H${x1} V${y0 + l} ` +
    `M${x1} ${y1 - l} V${y1} H${x1 - l} ` +
    `M${x0 + l} ${y1} H${x0} V${y1 - l}`
  );
}

/** Frame corner marks — same as the CAD drawing. */
const CORNER_MARKS = "M20 20 H44 M20 20 V44 M380 20 H356 M380 20 V44 M20 480 H44 M20 480 V456 M380 480 H356 M380 480 V456";

function useOn(active: boolean | undefined) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-15% 0px -15% 0px" });
  const reduce = useReducedMotion() ?? false;
  return { ref, reduce, on: reduce ? true : (active ?? inView) };
}

/** A four-point glint, centred on (x, y). */
const glint = (x: number, y: number, s: number) =>
  `M${x} ${y - s} V${y + s} M${x - s} ${y} H${x + s} M${x - s * 0.55} ${y - s * 0.55} L${x + s * 0.55} ${y + s * 0.55} M${x + s * 0.55} ${y - s * 0.55} L${x - s * 0.55} ${y + s * 0.55}`;

/** A full circle as a path that starts at 12 o'clock and runs clockwise. */
const circlePath = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx} ${cy + r} A${r} ${r} 0 1 1 ${cx} ${cy - r}`;

/** Drives a 0 → 1 (or any a → b) value once the visual is on, and rewinds it when it is not. */
function useRun(on: boolean, reduce: boolean, from: number, to: number, opts: { duration: number; delay: number; ease: readonly [number, number, number, number] }) {
  const mv = useMotionValue(reduce ? to : from);
  useEffect(() => {
    if (reduce) {
      mv.set(to);
      return;
    }
    if (!on) {
      mv.set(from);
      return;
    }
    const controls = animate(mv, to, opts);
    return () => controls.stop();
    // `opts` is a constant per call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, reduce, mv, from, to]);
  return mv;
}

/* ───────────────────────── 01 · Reference ───────────────────────── */

/** Measured on journey/inspiration.jpg (400 × 500 box). */
const FOCUS = {
  print: [78, 120, 323, 370] as const,
  print_inner: [93, 134, 309, 356] as const,
  frame: [158, 176, 250, 318] as const,
  stone: [203, 216] as const,
  leaders: [
    { y: 206, x0: 219 },
    { y: 238, x0: 216 },
    { y: 282, x0: 210 },
  ],
};

/**
 * A printed reference held on a dark desk. A viewfinder closes from the whole
 * print onto the ring, a hairline scan passes over the picture, and three
 * leaders note what is being read — the "what moved you" step.
 */
export function ReferenceVisual({ locale, active, sizes }: { locale: Locale; active?: boolean; sizes: string }) {
  const { ref, reduce, on } = useOn(active);
  const uid = useId().replace(/:/g, "");
  const [px0, py0, px1, py1] = FOCUS.print;
  const [fx0, fy0, fx1, fy1] = FOCUS.frame;
  const [ix0, iy0, ix1, iy1] = FOCUS.print_inner;
  const [sx, sy] = FOCUS.stone;

  const draw = (delay: number, duration = 1.4) => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: on ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
    transition: reduce ? { duration: 0 } : { duration, delay: on ? delay : 0, ease: EASE },
  });

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-night">
      <m.div
        className="absolute inset-0"
        initial={false}
        animate={{ scale: on || reduce ? 1 : 1.05 }}
        transition={reduce ? { duration: 0 } : { duration: on ? 3.2 : 0.4, ease: [0.2, 0.6, 0.2, 1] }}
      >
        <ImageSlot slot="journey.inspiration" locale={locale} sizes={sizes} showBrief={false} />

        <svg
          viewBox="0 0 400 500"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`scan-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={CHAMPAGNE} stopOpacity="0" />
              <stop offset="1" stopColor={CHAMPAGNE} stopOpacity="0.2" />
            </linearGradient>
            <clipPath id={`clip-${uid}`}>
              <rect x={ix0} y={iy0} width={ix1 - ix0} height={iy1 - iy0} />
            </clipPath>
          </defs>

          {/* hairline scan across the picture, once */}
          <g clipPath={`url(#clip-${uid})`}>
            <m.rect
              x={ix0}
              width={ix1 - ix0}
              height={46}
              fill={`url(#scan-${uid})`}
              initial={{ y: iy0 - 46, opacity: 0 }}
              animate={on ? { y: [iy0 - 46, iy1 - 14], opacity: [0, 0.9, 0.9, 0] } : { y: iy0 - 46, opacity: 0 }}
              transition={reduce ? { duration: 0 } : { duration: 3.4, delay: on ? 0.4 : 0, ease: "easeInOut", times: [0, 0.1, 0.85, 1] }}
            />
          </g>

          <g fill="none" stroke={CHAMPAGNE} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round">
            {/* viewfinder: closes from the whole print onto the ring */}
            <m.path
              d={brackets(px0, py0, px1, py1, 16)}
              strokeOpacity={0.9}
              initial={{ d: brackets(px0, py0, px1, py1, 16), opacity: 0 }}
              animate={
                reduce
                  ? { d: brackets(fx0, fy0, fx1, fy1), opacity: 1 }
                  : on
                    ? { d: brackets(fx0, fy0, fx1, fy1), opacity: 1 }
                    : { d: brackets(px0, py0, px1, py1, 16), opacity: 0 }
              }
              transition={reduce ? { duration: 0 } : { duration: on ? 2.6 : 0.3, delay: on ? 0.5 : 0, ease: [0.65, 0, 0.2, 1] }}
            />

            {/* crosshair on the stone */}
            <m.path d={`M${sx - 14} ${sy} H${sx - 6} M${sx + 6} ${sy} H${sx + 14} M${sx} ${sy - 14} V${sy - 6} M${sx} ${sy + 6} V${sy + 14}`} strokeOpacity={0.85} {...draw(2.6, 0.9)} />

            {/* leaders — what is being read */}
            {FOCUS.leaders.map((l, i) => (
              <g key={l.y}>
                <m.path d={`M${l.x0} ${l.y} H352 M352 ${l.y - 4} V${l.y + 4}`} strokeOpacity={0.7} {...draw(3.0 + i * 0.25, 1.3)} />
                <m.circle
                  cx={l.x0}
                  cy={l.y}
                  r={1.8}
                  fill={CHAMPAGNE}
                  stroke="none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: on ? 1 : 0 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.6, delay: on ? 3.0 + i * 0.25 : 0 }}
                />
              </g>
            ))}

            {/* frame marks, as in the CAD drawing */}
            <m.path d={CORNER_MARKS} strokeOpacity={0.5} {...draw(1.2, 1.4)} />
          </g>
        </svg>
      </m.div>
    </div>
  );
}

/* ───────────────────────── 04 · The piece ───────────────────────── */

/** Measured on journey/finished.jpg (400 × 500 box). */
const RING = {
  band: { cx: 200, cy: 288, r: 114 },
  stone: { cx: 201, cy: 152, r: 41 },
  top: [160, 242, 94] as const, // x0, x1, y of the width bar over the stone
  side: [334, 109, 402] as const, // x, y0, y1 of the height bar
};

const SPARKLE = "M232 118 V142 M220 130 H244 M224 122 L240 138 M240 122 L224 138";

/**
 * The CAD wireframe closes in on the finished ring: the dark plate lifts, the
 * construction lines trace the real piece and let go, one glint crosses the
 * stone. Closing beat of the story — then it rests.
 */
export function FinishedVisual({ locale, active, sizes }: { locale: Locale; active?: boolean; sizes: string }) {
  const { ref, reduce, on } = useOn(active);
  const uid = useId().replace(/:/g, "");
  const { band, stone, top, side } = RING;

  const draw = (delay: number, duration = 1.6) => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: on ? { pathLength: 1, opacity: [0, 1, 1, 0], transition: { pathLength: { duration, delay, ease: EASE }, opacity: { duration: 4.6, delay, times: [0, 0.12, 0.62, 1] } } } : { pathLength: 0, opacity: 0, transition: { duration: 0 } },
  });

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-night">
      <m.div
        className="absolute inset-0"
        initial={false}
        animate={{ scale: on || reduce ? 1 : 1.05 }}
        transition={reduce ? { duration: 0 } : { duration: on ? 3.6 : 0.4, ease: [0.2, 0.6, 0.2, 1] }}
      >
        <ImageSlot slot="journey.finished" locale={locale} sizes={sizes} showBrief={false} />

        {/* CAD plate — lifts to reveal the finished piece */}
        <m.div
          aria-hidden="true"
          className="absolute inset-0 bg-[#0c0b09]"
          initial={false}
          animate={{ opacity: reduce ? 0 : on ? 0 : 0.86 }}
          transition={reduce ? { duration: 0 } : on ? { duration: 2.4, delay: 2.2, ease: [0.4, 0, 0.2, 1] } : { duration: 0.3 }}
        />

        <svg
          viewBox="0 0 400 500"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <pattern id={`grid-${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" fill="none" stroke={CHAMPAGNE} strokeOpacity="0.1" strokeWidth="0.5" />
            </pattern>
          </defs>

          {/* construction grid — leaves with the plate */}
          <m.rect
            width="400"
            height="500"
            fill={`url(#grid-${uid})`}
            initial={false}
            animate={{ opacity: reduce ? 0 : on ? 0 : 1 }}
            transition={reduce ? { duration: 0 } : on ? { duration: 2.4, delay: 2.2 } : { duration: 0.3 }}
          />

          {!reduce ? (
            <g fill="none" stroke={CHAMPAGNE} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round">
              <m.path d="M200 70 V478" strokeDasharray="2 7" strokeOpacity={0.5} initial={{ opacity: 0 }} animate={{ opacity: on ? [0, 0.5, 0.5, 0] : 0 }} transition={{ duration: 4.6, delay: on ? 0.3 : 0, times: [0, 0.12, 0.62, 1] }} />
              <m.circle cx={band.cx} cy={band.cy} r={band.r} {...draw(0.2, 2.2)} />
              <m.circle cx={stone.cx} cy={stone.cy} r={stone.r} {...draw(0.9, 1.6)} />
              <m.path d={`M${top[0]} ${top[2]} H${top[1]} M${top[0]} ${top[2] - 5} V${top[2] + 5} M${top[1]} ${top[2] - 5} V${top[2] + 5}`} strokeOpacity={0.8} {...draw(1.4, 1.2)} />
              <m.path d={`M${side[0]} ${side[1]} V${side[2]} M${side[0] - 5} ${side[1]} H${side[0] + 5} M${side[0] - 5} ${side[2]} H${side[0] + 5}`} strokeOpacity={0.8} {...draw(1.6, 1.4)} />
            </g>
          ) : null}

          {/* frame marks stay — the quiet signature of the series */}
          <m.path
            d={CORNER_MARKS}
            fill="none"
            stroke={CHAMPAGNE}
            strokeWidth={0.9}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={on ? { pathLength: 1, opacity: 0.55 } : { pathLength: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 1.4, delay: on ? 1.2 : 0, ease: EASE }}
          />

          {/* one glint across the stone, then it rests */}
          {!reduce ? (
            <m.path
              d={SPARKLE}
              fill="none"
              stroke="#ffffff"
              strokeWidth={1}
              strokeLinecap="round"
              style={{ transformOrigin: "232px 130px", transformBox: "view-box" }}
              initial={{ opacity: 0, scale: 0.4, rotate: -20 }}
              animate={on ? { opacity: [0, 0.95, 0], scale: [0.4, 1, 0.8], rotate: [-20, 0, 12] } : { opacity: 0 }}
              transition={{ duration: 2.2, delay: on ? 4.4 : 0, ease: "easeInOut", repeat: on ? Infinity : 0, repeatDelay: 7 }}
            />
          ) : null}
        </svg>
      </m.div>
    </div>
  );
}


/* ───────────────────────── 05 · Production ───────────────────────── */

/** Measured on journey/setting.jpg (400 × 500 box). */
const BENCH = {
  stone: { cx: 189, cy: 231, r: 46 },
  prongs: [
    [153, 193],
    [228, 198],
    [224, 253],
    [149, 250],
  ] as const,
  contact: [198, 190] as const,
  frame: [128, 166, 250, 296] as const,
  outer: [56, 70, 344, 430] as const,
};

/**
 * The bench, under one warm light. A viewfinder closes onto the stone, the four
 * prongs are marked one after another as they are closed, and the contact point
 * of the tool keeps a slow, quiet pulse — craft shown as precision, in the same
 * hairline language as the drawing and the CAD.
 */
export function SettingVisual({ locale, active, sizes }: { locale: Locale; active?: boolean; sizes: string }) {
  const { ref, reduce, on } = useOn(active);
  const uid = useId().replace(/:/g, "");
  const { stone, prongs, contact } = BENCH;
  const [fx0, fy0, fx1, fy1] = BENCH.frame;
  const [ox0, oy0, ox1, oy1] = BENCH.outer;

  const draw = (delay: number, duration = 1.4) => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: on ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
    transition: reduce ? { duration: 0 } : { duration, delay: on ? delay : 0, ease: EASE },
  });

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-night">
      <m.div
        className="absolute inset-0"
        initial={false}
        animate={{ scale: on || reduce ? 1 : 1.05 }}
        transition={reduce ? { duration: 0 } : { duration: on ? 3.4 : 0.4, ease: [0.2, 0.6, 0.2, 1] }}
      >
        <ImageSlot slot="journey.setting" locale={locale} sizes={sizes} showBrief={false} />

        <svg
          viewBox="0 0 400 500"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`scan-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={CHAMPAGNE} stopOpacity="0" />
              <stop offset="1" stopColor={CHAMPAGNE} stopOpacity="0.2" />
            </linearGradient>
            <clipPath id={`clip-${uid}`}>
              <rect x={fx0 - 30} y={fy0 - 30} width={fx1 - fx0 + 60} height={fy1 - fy0 + 60} />
            </clipPath>
          </defs>

          <g clipPath={`url(#clip-${uid})`}>
            <m.rect
              x={fx0 - 30}
              width={fx1 - fx0 + 60}
              height={40}
              fill={`url(#scan-${uid})`}
              initial={{ y: fy0 - 70, opacity: 0 }}
              animate={on ? { y: [fy0 - 70, fy1 - 10], opacity: [0, 0.9, 0.9, 0] } : { y: fy0 - 70, opacity: 0 }}
              transition={reduce ? { duration: 0 } : { duration: 3, delay: on ? 1.8 : 0, ease: "easeInOut", times: [0, 0.1, 0.85, 1] }}
            />
          </g>

          <g fill="none" stroke={CHAMPAGNE} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round">
            {/* viewfinder closes onto the stone */}
            <m.path
              d={brackets(ox0, oy0, ox1, oy1, 16)}
              strokeOpacity={0.9}
              initial={{ d: brackets(ox0, oy0, ox1, oy1, 16), opacity: 0 }}
              animate={
                reduce || on
                  ? { d: brackets(fx0, fy0, fx1, fy1), opacity: 1 }
                  : { d: brackets(ox0, oy0, ox1, oy1, 16), opacity: 0 }
              }
              transition={reduce ? { duration: 0 } : { duration: on ? 2.6 : 0.3, delay: on ? 0.4 : 0, ease: [0.65, 0, 0.2, 1] }}
            />

            {/* stone outline + dimension bars (no values — nothing is specified here) */}
            <m.circle cx={stone.cx} cy={stone.cy} r={stone.r} strokeOpacity={0.6} {...draw(1.4, 1.8)} />
            <m.path d={`M${stone.cx - stone.r} 156 H${stone.cx + stone.r} M${stone.cx - stone.r} 151 V161 M${stone.cx + stone.r} 151 V161`} strokeOpacity={0.7} {...draw(2.0, 1.2)} />
            <m.path d={`M108 ${stone.cy - stone.r} V${stone.cy + stone.r} M103 ${stone.cy - stone.r} H113 M103 ${stone.cy + stone.r} H113`} strokeOpacity={0.7} {...draw(2.2, 1.2)} />

            {/* the four prongs, marked one after another */}
            {prongs.map(([x, y], i) => (
              <m.circle key={i} cx={x} cy={y} r={6} strokeOpacity={0.95} {...draw(3.0 + i * 0.5, 0.7)} />
            ))}

            {/* contact point of the tool — a slow, quiet pulse once the prongs are marked */}
            <m.circle
              cx={contact[0]}
              cy={contact[1]}
              r={4}
              strokeOpacity={0.9}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={on && !reduce ? { opacity: [0, 0.95, 0], scale: [0.6, 1.9, 2.4] } : { opacity: 0 }}
              style={{ transformOrigin: `${contact[0]}px ${contact[1]}px`, transformBox: "view-box" }}
              transition={{ duration: 2.2, delay: on ? 5.2 : 0, ease: "easeOut", repeat: on ? Infinity : 0, repeatDelay: 2.4 }}
            />

            {/* frame marks, as in the other chapters */}
            <m.path d={CORNER_MARKS} strokeOpacity={0.5} {...draw(1.2, 1.4)} />
          </g>
        </svg>
      </m.div>
    </div>
  );
}

/* ───────────────────────── 02 · Consultation ───────────────────────── */

/** Measured on journey/consultation.jpg (400 × 500 box). */
const TABLE = {
  outer: [34, 64, 366, 430] as const,
  frame: [88, 122, 284, 282] as const,
  stones: [
    [190, 169],
    [144, 186],
    [179, 202],
    [207, 192],
  ] as const,
  sketchFrame: [226, 312, 300, 396] as const,
  sketchStone: [246, 334] as const,
  link: "M207 206 C 214 252, 226 292, 244 322",
};

/**
 * The consultation table under one warm lamp. A viewfinder closes from the
 * whole table onto the tray, the loose stones are marked one after another,
 * a single hairline carries the choice across to the sketch — and the stones
 * glint, slowly, in turn. Listening shown as attention, never as text.
 */
export function ConsultationVisual({ locale, active, sizes }: { locale: Locale; active?: boolean; sizes: string }) {
  const { ref, reduce, on } = useOn(active);
  const [ox0, oy0, ox1, oy1] = TABLE.outer;
  const [fx0, fy0, fx1, fy1] = TABLE.frame;
  const [kx0, ky0, kx1, ky1] = TABLE.sketchFrame;
  const [sx, sy] = TABLE.sketchStone;

  const draw = (delay: number, duration = 1.4) => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: on ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
    transition: reduce ? { duration: 0 } : { duration, delay: on ? delay : 0, ease: EASE },
  });

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-night">
      <m.div
        className="absolute inset-0"
        initial={false}
        animate={{ scale: on || reduce ? 1 : 1.05 }}
        transition={reduce ? { duration: 0 } : { duration: on ? 3.4 : 0.4, ease: [0.2, 0.6, 0.2, 1] }}
      >
        <ImageSlot slot="journey.consultation" locale={locale} sizes={sizes} showBrief={false} />

        {/* the lamp breathes — barely */}
        <m.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-screen"
          style={{ background: "radial-gradient(ellipse 58% 46% at 32% 34%, rgba(255,205,140,0.2), transparent 72%)" }}
          initial={{ opacity: 0 }}
          animate={on && !reduce ? { opacity: [0.35, 1, 0.35] } : { opacity: reduce && on ? 0.6 : 0 }}
          transition={reduce ? { duration: 0 } : { duration: 8, ease: "easeInOut", repeat: on ? Infinity : 0 }}
        />

        <svg
          viewBox="0 0 400 500"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <g fill="none" stroke={CHAMPAGNE} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round">
            {/* viewfinder: the whole table → the tray */}
            <m.path
              d={brackets(ox0, oy0, ox1, oy1, 16)}
              strokeOpacity={0.9}
              initial={{ d: brackets(ox0, oy0, ox1, oy1, 16), opacity: 0 }}
              animate={
                reduce || on
                  ? { d: brackets(fx0, fy0, fx1, fy1), opacity: 1 }
                  : { d: brackets(ox0, oy0, ox1, oy1, 16), opacity: 0 }
              }
              transition={reduce ? { duration: 0 } : { duration: on ? 2.6 : 0.3, delay: on ? 0.4 : 0, ease: [0.65, 0, 0.2, 1] }}
            />

            {/* the stones, marked one after another */}
            {TABLE.stones.map(([x, y], i) => (
              <m.circle key={i} cx={x} cy={y} r={12} strokeOpacity={0.85} {...draw(1.6 + i * 0.4, 0.8)} />
            ))}

            {/* the choice travels to the sketch */}
            <m.path d={TABLE.link} strokeOpacity={0.75} {...draw(3.0, 1.8)} />
            <m.circle
              cx={207}
              cy={206}
              r={1.8}
              fill={CHAMPAGNE}
              stroke="none"
              initial={{ opacity: 0 }}
              animate={{ opacity: on ? 1 : 0 }}
              transition={reduce ? { duration: 0 } : { duration: 0.6, delay: on ? 3.0 : 0 }}
            />

            {/* the sketch is read: bracket + crosshair on its stone */}
            <m.path d={brackets(kx0, ky0, kx1, ky1, 10)} strokeOpacity={0.9} {...draw(4.2, 1.2)} />
            <m.path d={`M${sx - 9} ${sy} H${sx - 4} M${sx + 4} ${sy} H${sx + 9} M${sx} ${sy - 9} V${sy - 4} M${sx} ${sy + 4} V${sy + 9}`} strokeOpacity={0.85} {...draw(4.8, 0.8)} />

            {/* frame marks, as in the other chapters */}
            <m.path d={CORNER_MARKS} strokeOpacity={0.5} {...draw(1.2, 1.4)} />
          </g>

          {/* glints, in turn */}
          {!reduce
            ? TABLE.stones.map(([x, y], i) => (
                <m.path
                  key={i}
                  d={glint(x + 3, y - 3, 8)}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={0.9}
                  strokeLinecap="round"
                  style={{ transformOrigin: `${x + 3}px ${y - 3}px`, transformBox: "view-box" }}
                  initial={{ opacity: 0, scale: 0.3, rotate: -15 }}
                  animate={on ? { opacity: [0, 0.95, 0], scale: [0.3, 1, 0.6], rotate: [-15, 0, 10] } : { opacity: 0 }}
                  transition={{ duration: 1.8, delay: on ? 3.2 + i * 1.1 : 0, ease: "easeInOut", repeat: on ? Infinity : 0, repeatDelay: 4.4 }}
                />
              ))
            : null}
        </svg>
      </m.div>
    </div>
  );
}

/* ───────────────────────── 03 · Sketch ───────────────────────── */

/** Measured on journey/sketch.jpg (400 × 500 box). */
const SKETCH = {
  stone: { cx: 203, cy: 151, r: 40 },
  band: { cx: 202, cy: 290, r: 103 },
  axisX: 202,
  crossY: 281,
  groundY: 403,
};
const PAPER = "#f3ebdb";
const GRAPHITE = "#2a2723";

/**
 * The sketch draws itself. The photograph is covered by a sheet of its own
 * paper; the pencil's path — the axis, the cross line, the band, the stone, the
 * ground — wipes that sheet away stroke by stroke, so the finished drawing is
 * revealed exactly as it was drawn. A pencil point rides the band.
 */
export function SketchVisual({ locale, active, sizes }: { locale: Locale; active?: boolean; sizes: string }) {
  const { ref, reduce, on } = useOn(active);
  const uid = useId().replace(/:/g, "");
  const { stone, band, axisX, crossY, groundY } = SKETCH;

  const p = useRun(on, reduce, 0, 1, { duration: 2.8, delay: 0.7, ease: EASE });
  const tipX = useTransform(p, (v) => band.cx + band.r * Math.sin(v * Math.PI * 2));
  const tipY = useTransform(p, (v) => band.cy - band.r * Math.cos(v * Math.PI * 2));
  const tipOpacity = useTransform(p, (v) => (v > 0.002 && v < 0.998 ? 0.9 : 0));

  // Strokes that wipe the cover away. Black = "paper removed".
  const wipe = (delay: number, duration: number) => ({
    initial: { pathLength: 0 },
    animate: { pathLength: on || reduce ? 1 : 0 },
    transition: reduce ? { duration: 0 } : { duration: on ? duration : 0.3, delay: on ? delay : 0, ease: EASE },
  });

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-night">
      <m.div
        className="absolute inset-0"
        initial={false}
        animate={{ scale: on || reduce ? 1 : 1.04 }}
        transition={reduce ? { duration: 0 } : { duration: on ? 3.4 : 0.4, ease: [0.2, 0.6, 0.2, 1] }}
      >
        <ImageSlot slot="journey.sketch" locale={locale} sizes={sizes} showBrief={false} />

        <svg
          viewBox="0 0 400 500"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <mask id={`paper-${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="500">
              <rect width="400" height="500" fill="#fff" />
              <g fill="none" stroke="#000" strokeLinecap="round">
                <m.path d={`M${axisX} 56 V474`} strokeWidth={14} {...wipe(0.2, 1.8)} />
                <m.path d={`M36 ${crossY} H366`} strokeWidth={14} {...wipe(0.5, 1.8)} />
                <m.path d={circlePath(band.cx, band.cy, band.r)} strokeWidth={36} style={{ pathLength: p }} />
                <m.path d={`M70 ${groundY} H340`} strokeWidth={22} {...wipe(2.6, 1.4)} />
              </g>
              <m.circle
                cx={stone.cx}
                cy={stone.cy}
                fill="#000"
                initial={{ r: 0 }}
                animate={{ r: on || reduce ? 64 : 0 }}
                transition={reduce ? { duration: 0 } : { duration: on ? 1.6 : 0.3, delay: on ? 1.8 : 0, ease: EASE }}
              />
              {/* whatever the pencil did not touch — dimension ticks, hatching — settles in last */}
              <m.rect
                width="400"
                height="500"
                fill="#000"
                initial={{ opacity: 0 }}
                animate={{ opacity: on || reduce ? 1 : 0 }}
                transition={reduce ? { duration: 0 } : { duration: on ? 1.4 : 0.3, delay: on ? 3.6 : 0 }}
              />
            </mask>
          </defs>

          <rect width="400" height="500" fill={PAPER} mask={`url(#paper-${uid})`} />

          {/* the pencil point */}
          {!reduce ? (
            <>
              <m.circle cx={tipX} cy={tipY} r={5} fill="none" stroke={GRAPHITE} strokeWidth={0.5} style={{ opacity: tipOpacity }} />
              <m.circle cx={tipX} cy={tipY} r={1.6} fill={GRAPHITE} style={{ opacity: tipOpacity }} />
            </>
          ) : null}

          {/* frame marks — graphite on paper */}
          <m.path
            d={CORNER_MARKS}
            fill="none"
            stroke={GRAPHITE}
            strokeWidth={0.9}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={on ? { pathLength: 1, opacity: 0.4 } : { pathLength: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 1.4, delay: on ? 4.2 : 0, ease: EASE }}
          />
        </svg>
      </m.div>
    </div>
  );
}

/* ───────────────────────── 04 · CAD ───────────────────────── */

/** Measured on journey/cad.jpg (400 × 500 box). */
const CAD = {
  band: { cx: 199.5, cy: 292, ro: 124, ri: 96 },
  stone: { cx: 199.5, cy: 141, r: 44 },
  /** Where the sweep starts — just clear of the prongs. */
  from: 20,
};
const CAD_BG = "#212121";

const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [CAD.band.cx + r * Math.sin(a), CAD.band.cy - r * Math.cos(a)] as const;
};

/** Right half of the band, from `deg` (clockwise from 12 o'clock) down to 6 o'clock. */
function sector(deg: number) {
  const { cx, cy, ro, ri } = CAD.band;
  const [ox, oy] = pt(ro, deg);
  const [ix, iy] = pt(ri, deg);
  return `M${ox} ${oy} A${ro} ${ro} 0 0 1 ${cx} ${cy + ro} L${cx} ${cy + ri} A${ri} ${ri} 0 0 0 ${ix} ${iy} Z`;
}

const halfArc = (r: number) => `M${CAD.band.cx} ${CAD.band.cy - r} A${r} ${r} 0 0 1 ${CAD.band.cx} ${CAD.band.cy + r}`;

const MESH_RADIALS = Array.from({ length: 33 }, (_, i) => {
  const [x0, y0] = pt(CAD.band.ri, 20 + i * 5);
  const [x1, y1] = pt(CAD.band.ro, 20 + i * 5);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}`;
}).join(" ");

/**
 * The model takes shape. The left half of the band is already a champagne
 * wireframe; the right half starts as the same mesh — then a radial line sweeps
 * clockwise round the ring and the wireframe resolves into solid platinum
 * behind it. Wireframe → solid, in one gesture; the stone glints at the end.
 */
export function CadVisual({ locale, active, sizes }: { locale: Locale; active?: boolean; sizes: string }) {
  const { ref, reduce, on } = useOn(active);
  const uid = useId().replace(/:/g, "");
  const { stone, band } = CAD;
  const [fx, fy] = [stone.cx, stone.cy];

  const phi = useRun(on, reduce, CAD.from, 180, { duration: 2.8, delay: 2.4, ease: [0.45, 0, 0.25, 1] });
  const d = useTransform(phi, sector);
  const edge = useTransform(phi, (v) => {
    const [x0, y0] = pt(band.ri - 7, v);
    const [x1, y1] = pt(band.ro + 7, v);
    return `M${x0} ${y0} L${x1} ${y1}`;
  });
  const edgeOpacity = useTransform(phi, (v) => (v > CAD.from + 0.5 && v < 179.5 ? 1 : 0));

  const draw = (delay: number, duration = 1.4) => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: on ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
    transition: reduce ? { duration: 0 } : { duration, delay: on ? delay : 0, ease: EASE },
  });

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-night">
      <m.div
        className="absolute inset-0"
        initial={false}
        animate={{ scale: on || reduce ? 1 : 1.05 }}
        transition={reduce ? { duration: 0 } : { duration: on ? 3.4 : 0.4, ease: [0.2, 0.6, 0.2, 1] }}
      >
        <ImageSlot slot="journey.cad" locale={locale} sizes={sizes} showBrief={false} />

        <svg
          viewBox="0 0 400 500"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`scan-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={CHAMPAGNE} stopOpacity="0" />
              <stop offset="1" stopColor={CHAMPAGNE} stopOpacity="0.2" />
            </linearGradient>
            <pattern id={`grid-${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" fill="none" stroke={CHAMPAGNE} strokeOpacity="0.08" strokeWidth="0.5" />
            </pattern>
            <clipPath id={`cover-${uid}`}>
              <m.path d={d} />
            </clipPath>
          </defs>

          {/* the unresolved half of the band: dark plate + wireframe, until the sweep passes */}
          {!reduce ? (
            <>
              <m.path d={d} fill={CAD_BG} />
              <g clipPath={`url(#cover-${uid})`}>
                <rect width="400" height="500" fill={`url(#grid-${uid})`} />
                <g fill="none" stroke={CHAMPAGNE} strokeWidth={0.8} strokeLinecap="round">
                  <m.path d={MESH_RADIALS} strokeOpacity={0.4} initial={{ opacity: 0 }} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 1.4, delay: on ? 1.3 : 0 }} />
                  <m.path d={halfArc(band.ri)} strokeOpacity={0.8} {...draw(0.6, 1.8)} />
                  <m.path d={halfArc((band.ri + band.ro) / 2)} strokeOpacity={0.5} {...draw(0.8, 1.8)} />
                  <m.path d={halfArc(band.ro)} strokeOpacity={0.8} {...draw(1.0, 1.8)} />
                </g>
              </g>
              {/* the sweep line */}
              <m.path d={edge} fill="none" stroke="#f1e6c8" strokeWidth={1.2} strokeLinecap="round" style={{ opacity: edgeOpacity }} />
            </>
          ) : null}

          {/* a single scan, once, over the whole plate */}
          {!reduce ? (
            <m.rect
              width="400"
              height={60}
              fill={`url(#scan-${uid})`}
              initial={{ y: -60, opacity: 0 }}
              animate={on ? { y: [-60, 480], opacity: [0, 0.9, 0.9, 0] } : { y: -60, opacity: 0 }}
              transition={{ duration: 3.4, delay: on ? 0.3 : 0, ease: "easeInOut", times: [0, 0.1, 0.85, 1] }}
            />
          ) : null}

          <g fill="none" stroke={CHAMPAGNE} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round">
            {/* the stone is read first: outline + crosshair */}
            <m.circle cx={stone.cx} cy={stone.cy} r={stone.r} strokeOpacity={0.55} {...draw(1.0, 1.8)} />
            <m.path d={`M${fx - 12} ${fy} H${fx - 5} M${fx + 5} ${fy} H${fx + 12} M${fx} ${fy - 12} V${fy - 5} M${fx} ${fy + 5} V${fy + 12}`} strokeOpacity={0.85} {...draw(1.8, 0.9)} />

            {/* band centre, a quiet dotted ring */}
            <m.circle cx={band.cx} cy={band.cy} r={(band.ri + band.ro) / 2} strokeOpacity={0.3} strokeDasharray="1 5" initial={{ opacity: 0 }} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 1.6, delay: on ? 2.2 : 0 }} />

            {/* frame marks, as in the other chapters */}
            <m.path d={CORNER_MARKS} strokeOpacity={0.5} {...draw(0.4, 1.4)} />
          </g>

          {/* one glint on the stone once the model is solid, then it rests and returns */}
          {!reduce ? (
            <m.path
              d={glint(stone.cx + 18, stone.cy - 16, 11)}
              fill="none"
              stroke="#ffffff"
              strokeWidth={1}
              strokeLinecap="round"
              style={{ transformOrigin: `${stone.cx + 18}px ${stone.cy - 16}px`, transformBox: "view-box" }}
              initial={{ opacity: 0, scale: 0.4, rotate: -20 }}
              animate={on ? { opacity: [0, 0.95, 0], scale: [0.4, 1, 0.8], rotate: [-20, 0, 12] } : { opacity: 0 }}
              transition={{ duration: 2.2, delay: on ? 5.4 : 0, ease: "easeInOut", repeat: on ? Infinity : 0, repeatDelay: 7 }}
            />
          ) : null}
        </svg>
      </m.div>
    </div>
  );
}
