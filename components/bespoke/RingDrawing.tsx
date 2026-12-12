"use client";

import { useId, useRef } from "react";
import { m, useInView, useReducedMotion } from "framer-motion";

/**
 * Vector drawing of a solitaire ring in two voices:
 *  - "sketch": graphite on cream paper, hand-wobble filter, strokes draw on.
 *  - "cad":    champagne wireframe on a dark grid, with dimension marks.
 * Used by the Bespoke Journey until real sketch / CAD imagery is supplied.
 * Illustrative geometry only — not a depiction of any specific Diamond&Luxury piece.
 */
const crown = "M160 128 L240 128 L272 170 L128 170 Z";
const girdle = "M128 170 L272 170 L272 177 L128 177 Z";
const pavilion = "M128 177 L200 226 L272 177";
const pavilionFacets = "M164 177 L200 226 M200 177 L200 226 M236 177 L200 226";
const crownFacets = "M160 128 L150 170 L180 128 L176 170 L200 128 L200 170 L220 128 L224 170 L240 128 L250 170";
const prongL = "M138 223 C 135 205 130 190 128 177";
const prongR = "M262 223 C 265 205 270 190 272 177";
const sparkle = "M286 112 L286 136 M274 124 L298 124 M278 116 L294 132 M294 116 L278 132";

const outline = [crown, girdle, pavilion, pavilionFacets, crownFacets, prongL, prongR];

export function RingDrawing({
  variant,
  active,
  className,
}: {
  variant: "sketch" | "cad";
  /** Controlled by a parent (sticky journey). If omitted, draws when scrolled into view. */
  active?: boolean;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { margin: "-15% 0px -15% 0px" });
  const reduce = useReducedMotion();
  const on = reduce ? true : (active ?? inView);
  const uid = useId().replace(/:/g, "");
  const sketch = variant === "sketch";

  const stroke = sketch ? "#2a2723" : "#d8c8a4";
  const sw = sketch ? 1.5 : 0.9;

  const draw = (i: number, d: number = 1.9) => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: on ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
    transition: { duration: d, delay: on ? 0.15 + i * 0.12 : 0, ease: [0.5, 0, 0.2, 1] as const },
  });

  // Dashed strokes can't use pathLength (framer owns strokeDasharray) — fade them in instead.
  const fade = (i: number) => ({
    initial: { opacity: 0 },
    animate: { opacity: on ? 1 : 0 },
    transition: { duration: 1.6, delay: on ? 0.6 + i * 0.1 : 0 },
  });

  return (
    <svg
      ref={ref}
      viewBox="0 0 400 500"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label={sketch ? "Hand sketch of a ring" : "CAD wireframe of a ring"}
    >
      <defs>
        {sketch ? (
          <filter id={`rough-${uid}`} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" />
          </filter>
        ) : (
          <pattern id={`grid-${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="#d8c8a4" strokeOpacity="0.09" strokeWidth="0.5" />
          </pattern>
        )}
        <radialGradient id={`vig-${uid}`} cx="50%" cy="46%" r="70%">
          <stop offset="55%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity={sketch ? 0.1 : 0.55} />
        </radialGradient>
      </defs>

      <rect width="400" height="500" fill={sketch ? "#efe7d6" : "#0c0b09"} />
      {!sketch ? <rect width="400" height="500" fill={`url(#grid-${uid})`} /> : null}
      {sketch ? (
        <g stroke="#2a2723" strokeOpacity="0.07" strokeWidth="0.6">
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={`M0 ${40 + i * 30}H400`} />
          ))}
        </g>
      ) : null}

      <g
        fill="none"
        stroke={stroke}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={sketch ? `url(#rough-${uid})` : undefined}
      >
        {/* centre axis */}
        <m.path
          d="M200 84 V492"
          strokeDasharray="2 7"
          strokeOpacity={sketch ? 0.35 : 0.4}
          {...fade(0)}
        />

        {/* band */}
        <m.circle cx="200" cy="345" r="125" {...draw(0, 2.4)} />
        <m.circle cx="200" cy="345" r="103" {...draw(1, 2.4)} />
        {!sketch ? (
          <>
            <m.circle cx="200" cy="345" r="114" strokeOpacity={0.35} strokeDasharray="1 5" {...fade(2)} />
            <m.ellipse cx="200" cy="345" rx="125" ry="38" strokeOpacity={0.3} {...draw(3, 2.4)} />
          </>
        ) : null}

        {/* stone + setting */}
        {outline.map((d, i) => (
          <m.path key={i} d={d} {...draw(i + 2)} />
        ))}

        {sketch ? (
          <>
            {/* second pencil pass for a drawn feel */}
            <m.path d={crown} strokeOpacity={0.3} transform="translate(1.4 1)" {...draw(9, 2.2)} />
            <m.path d={pavilion} strokeOpacity={0.3} transform="translate(-1.2 1.2)" {...draw(10, 2.2)} />
            <m.circle cx="200" cy="345" r="124" strokeOpacity={0.28} transform="translate(1.6 -1)" {...draw(11, 2.6)} />
            <m.path d={sparkle} strokeWidth={1.1} {...draw(12, 1.2)} />
          </>
        ) : (
          <>
            {/* dimension marks (no values — nothing is specified here) */}
            <m.path d="M160 104 H240 M160 99 V109 M240 99 V109" strokeOpacity={0.7} {...draw(9, 1.6)} />
            <m.path d="M296 128 V226 M291 128 H301 M291 226 H301" strokeOpacity={0.7} {...draw(10, 1.6)} />
            <m.path d="M75 345 H325 M200 220 V470" strokeOpacity={0.25} strokeDasharray="1 4" {...fade(5)} />
            <m.path d="M20 20 H44 M20 20 V44 M380 20 H356 M380 20 V44 M20 480 H44 M20 480 V456 M380 480 H356 M380 480 V456" strokeOpacity={0.55} {...draw(12, 1.4)} />
          </>
        )}
      </g>

      {!sketch ? (
        <m.rect
          x="0"
          width="400"
          height="60"
          fill={`url(#scan-${uid})`}
          initial={{ y: -60, opacity: 0 }}
          animate={on ? { y: [60, 440, 60], opacity: 0.5 } : { opacity: 0 }}
          transition={{ duration: 9, repeat: on ? Infinity : 0, ease: "easeInOut" }}
        />
      ) : null}
      {!sketch ? (
        <defs>
          <linearGradient id={`scan-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d8c8a4" stopOpacity="0" />
            <stop offset="1" stopColor="#d8c8a4" stopOpacity="0.16" />
          </linearGradient>
        </defs>
      ) : null}
      <rect width="400" height="500" fill={`url(#vig-${uid})`} />
    </svg>
  );
}
