"use client";

import Image from "next/image";
import type { Ref } from "react";
import { BASE_BOX } from "@/lib/orbit";
import type { OrbitStoneSpec } from "@/types/gemstones";
import { GemArt } from "./GemArt";
import { PALETTES } from "./gem-geometry";

interface GemstoneProps {
  spec: OrbitStoneSpec;
  /** Screen-reader name, already localised ("Round Brilliant pırlanta hakkında bilgi görüntüle"). */
  label: string;
  open: boolean;
  /** Roving tabindex: exactly one stone is a Tab stop; arrows move between stones. */
  tabStop: boolean;
  onActivate: (id: string) => void;
  /** Outer element — receives transform / opacity / brightness from the orbit. */
  itemRef: Ref<HTMLButtonElement>;
  /** Inner element — receives the (rarely changing) depth blur. */
  innerRef: Ref<HTMLDivElement>;
}

/**
 * One stone. Position, scale, depth, hover and selection are driven imperatively
 * by `useGemstoneOrbit`, so React never re-renders per frame.
 *
 * It is a real <button> for keyboard and assistive tech, but `pointer-events: none`:
 * mouse and touch are hit-tested in the orbit loop (the stones move, and a generous
 * 48 px target beats the visual size). Enter / Space activate the button itself.
 */
export function Gemstone({ spec, label, open, tabStop, onActivate, itemRef, innerRef }: GemstoneProps) {
  const palette = PALETTES[spec.material];
  return (
    <button
      ref={itemRef}
      type="button"
      data-gem={spec.id}
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={open}
      tabIndex={tabStop ? 0 : -1}
      onClick={() => onActivate(spec.id)}
      className="group pointer-events-none absolute left-0 top-0 block appearance-none border-0 bg-transparent p-0 outline-none will-change-[transform,opacity]"
      style={{ width: BASE_BOX, height: BASE_BOX, opacity: 0 }}
    >
      {/* Reflection halo — a quiet tint of the stone's own colour, never a glow. */}
      <div
        aria-hidden="true"
        className="absolute -inset-[26%] rounded-full"
        style={{ background: `radial-gradient(closest-side, ${palette.halo}, transparent 72%)` }}
      />
      <div ref={innerRef} aria-hidden="true" className="relative h-full w-full">
        {spec.orbitSrc ? (
          // Orbit artwork: 768 px master in a 256 px box (3×) — never upscaled.
          <Image
            src={spec.orbitSrc}
            alt=""
            width={BASE_BOX * 3}
            height={BASE_BOX * 3}
            sizes={`${BASE_BOX}px`}
            quality={90}
            // Eager, default priority: the stones are the hero's main visual, so they should
            // start downloading with the page (the headline is text, so LCP is unaffected).
            loading="eager"
            decoding="async"
            draggable={false}
            className="h-full w-full select-none object-contain"
          />
        ) : (
          <GemArt cut={spec.cut} material={spec.material} />
        )}
      </div>
      {/* Keyboard focus ring — a fine champagne circle around the stone. */}
      <span
        aria-hidden="true"
        className="absolute inset-[-2%] rounded-full border border-champagne opacity-0 transition-opacity duration-300 group-focus-visible:opacity-100"
      />
    </button>
  );
}
