"use client";

import { useRef } from "react";
import { m, useScroll, useTransform } from "framer-motion";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { useMediaQuery } from "@/lib/hooks";
import type { Locale } from "@/lib/i18n";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { Reveal, RevealText } from "@/components/ui/Reveal";

// Horizontal film-strip geometry, in vw (keeps the scroll distance exact).
const PANEL_VW = 46;
const GAP_VW = 4;
const TAIL_VW = 22;

export function Craftsmanship({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { craftsmanship: c } = dict;
  const desktop = useMediaQuery("(min-width: 1024px)");
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const horizontal = desktop && !reduced;

  const n = c.stages.length;
  const travel = n * PANEL_VW + (n - 1) * GAP_VW + TAIL_VW + 4.5 - 100; // vw

  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], ["0vw", `-${travel}vw`]);
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section id="craftsmanship" data-tone="dark" aria-labelledby="craft-title" className="relative border-t border-pearl/10 bg-night-soft text-pearl">
      <div className="shell pt-[clamp(6rem,13vw,13rem)] pb-16 lg:pb-20">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Eyebrow className="mb-10 text-champagne-soft">{c.eyebrow}</Eyebrow>
            <RevealText as="h2" id="craft-title" text={c.title} className="display-xl text-balance" />
          </div>
          <Reveal className="lg:col-span-3 lg:col-start-10 lg:self-end lg:pb-3" delay={0.3}>
            <p className="lead max-w-xs text-pearl/70">{c.lead}</p>
          </Reveal>
        </div>
      </div>

      <div
        ref={ref}
        style={horizontal ? { height: `calc(100vh + ${travel}vw)` } : undefined}
        className="relative"
      >
        <div className={clsx(horizontal && "sticky top-0 flex h-screen flex-col justify-center overflow-hidden")}>
          <m.ol
            style={horizontal ? { x, paddingLeft: "var(--gutter)" } : undefined}
            className={clsx(
              "flex",
              horizontal
                ? "w-max items-start will-change-transform"
                : "no-scrollbar snap-x snap-mandatory gap-5 overflow-x-auto px-[var(--gutter)] pb-4 [scroll-padding-inline:var(--gutter)]",
            )}
          >
            {c.stages.map((stage, i) => (
              <li
                key={stage.id}
                className={clsx("shrink-0", !horizontal && "snap-start")}
                style={
                  horizontal
                    ? { width: `${PANEL_VW}vw`, marginRight: i < n - 1 ? `${GAP_VW}vw` : `${TAIL_VW}vw` }
                    : undefined
                }
              >
                <figure className={clsx(!horizontal && "w-[80vw] sm:w-[56vw] md:w-[42vw]")}>
                  <div className={clsx("relative overflow-hidden bg-night-soft", horizontal ? "aspect-[4/3]" : "aspect-[4/5]")}>
                    <ImageSlot
                      slot={`craft.${stage.id}`}
                      locale={locale}
                      sizes="(min-width:1024px) 46vw, 80vw"
                      animated={false}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute left-5 top-4 font-serif text-5xl font-light italic text-pearl/90 mix-blend-difference md:text-6xl"
                    >
                      {stage.no}
                    </span>
                  </div>
                  <figcaption className="mt-5 flex items-start justify-between gap-6 lg:gap-10">
                    <h3 className="font-serif text-[clamp(1.9rem,3.2vw,3.4rem)] font-normal leading-[1.02] tracking-[-0.018em] text-balance">
                      {stage.title}
                    </h3>
                    <p className="max-w-[18rem] pt-1.5 text-[clamp(1rem,1.15vw,1.125rem)] font-light leading-[1.65] text-pearl/75">
                      {stage.text}
                    </p>
                  </figcaption>
                </figure>
              </li>
            ))}
          </m.ol>

          {horizontal ? (
            <div className="shell mt-14 flex items-center gap-6" aria-hidden="true">
              <span className="label-caps text-pearl/50">{c.scrollHint}</span>
              <span className="relative block h-px flex-1 bg-pearl/15">
                <m.span className="absolute inset-0 origin-left bg-champagne-soft" style={{ scaleX: bar }} />
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {!horizontal ? <div className="pb-[clamp(5rem,10vw,9rem)]" /> : <div className="pb-8" />}
    </section>
  );
}
