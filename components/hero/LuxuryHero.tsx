"use client";

import { useRef } from "react";
import { m, useScroll } from "framer-motion";
import { useMediaQuery } from "@/lib/hooks";
import { DETAIL } from "@/lib/orbit";
import type { Dictionary } from "@/content/en";
import type { Locale } from "@/lib/i18n";
import { GemstoneDetail } from "./GemstoneDetail";
import { GemstoneOrbit } from "./GemstoneOrbit";
import { useSelectedGemstone } from "./useSelectedGemstone";
import { HeroContent } from "./HeroContent";

/**
 * Home hero — an orbital gemstone showcase around the maison's statement.
 *
 * The section is one `--hero-extra` taller than the viewport; the copy still
 * centres in the first 100svh, and the extra black below holds the front arc of
 * the orbit (and its hover labels) so they never reach the light section beneath.
 *
 * Layers (back → front):
 *   backdrop light  ·  rear stones (z < 50)  ·  copy (z 50)  ·  front stones (z > 50)
 */
export function LuxuryHero({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { hero, common, gems } = dict;
  const { selectedId, select, close } = useSelectedGemstone();
  // Wide screens get a floating panel; everything narrower gets a bottom sheet.
  const panelMode = useMediaQuery(`(min-width: ${DETAIL.panelMin}px)`);
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });

  return (
    <section
      ref={ref}
      data-tone="dark"
      aria-labelledby="hero-title"
      className="warm-edge-b relative isolate flex h-[calc(100svh+var(--hero-extra))] min-h-[calc(640px+var(--hero-extra))] items-center justify-center overflow-hidden bg-night pb-[var(--hero-extra)] text-pearl [--hero-extra:clamp(4.5rem,10svh,7rem)]"
    >
      {/* 1 · the room appears */}
      <m.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.8 }}
      >
        {/* A single, very quiet pool of light behind the brand. */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 62% 52% at 50% 50%, rgba(255,255,255,0.045), transparent 62%)",
          }}
        />
        {/* The floor the front arc passes over. */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 58% 16% at 50% 90%, rgba(216,200,164,0.06), transparent 70%)",
          }}
        />
        {/* Vignette keeps the edges black. */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 75% at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)",
          }}
        />
      </m.div>

      {/* On phones / tablets the sheet takes the screen: the copy steps back so the stone reads cleanly. */}
      <div
        data-dim={selectedId !== null && !panelMode}
        className="relative z-50 flex w-full justify-center transition-opacity duration-700 ease-luxe data-[dim=true]:opacity-20"
      >
        <HeroContent locale={locale} hero={hero} scrollProgress={scrollYProgress} />
      </div>

      {/* After the copy in DOM order, so Tab reaches the hero's own links before the stones. */}
      <GemstoneOrbit
        locale={locale}
        gems={gems}
        selectedId={selectedId}
        panelMode={panelMode}
        onSelect={select}
        onDismiss={close}
      />

      <GemstoneDetail locale={locale} gems={gems} selectedId={selectedId} panelMode={panelMode} onClose={close} />

      {/* Scroll cue — vertical, on the right edge */}
      <div
        aria-hidden="true"
        className="absolute right-[calc(var(--gutter)/2-0.5rem)] top-[calc(50%-var(--hero-extra)/2)] z-10 hidden -translate-y-1/2 flex-col items-center gap-4 text-pearl/55 nav:flex"
      >
        <span className="label-caps text-[0.6rem] [writing-mode:vertical-rl]">{common.scroll}</span>
        <span className="relative block h-14 w-px overflow-hidden bg-pearl/20">
          <m.span
            className="absolute inset-x-0 top-0 block h-1/2 bg-pearl"
            animate={{ y: ["-100%", "200%"] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
      </div>
    </section>
  );
}
