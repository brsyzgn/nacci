"use client";

import { m, useTransform, type MotionValue } from "framer-motion";
import type { Dictionary } from "@/content/en";
import { localizedHref, type Locale } from "@/lib/i18n";
import { ButtonLink } from "@/components/ui/Button";
import { RevealText } from "@/components/ui/Reveal";
import { Wordmark } from "@/components/ui/Wordmark";

const EASE = [0.22, 0.8, 0.2, 1] as const;

interface HeroContentProps {
  locale: Locale;
  hero: Dictionary["hero"];
  /** 0 → 1 as the hero scrolls out of view. */
  scrollProgress: MotionValue<number>;
}

/**
 * The still centre of the hero. Entrance order (seconds):
 * eyebrow 0.25 → wordmark 0.4 → statement 0.7/1.2 → lead + CTAs 1.6.
 * The gemstones start entering at ~0.5 s (see TIMING in useGemstoneOrbit).
 *
 * Sits at z-50 inside the hero's stacking context so the orbit's rear stones
 * pass behind it and its front stones in front.
 */
export function HeroContent({ locale, hero, scrollProgress }: HeroContentProps) {
  const y = useTransform(scrollProgress, [0, 1], ["0%", "-9%"]);
  const opacity = useTransform(scrollProgress, [0, 0.6], [1, 0]);

  return (
    <m.div
      style={{ y, opacity }}
      className="relative z-50 flex w-full flex-col items-center px-10 pb-[11svh] pt-[calc(var(--header-h)+1rem)] text-center sm:px-12"
    >
      <m.p
        data-orbit-ceiling
        className="eyebrow mb-[clamp(0.75rem,2.4svh,1.5rem)] flex items-center gap-4 text-champagne-soft"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.6, delay: 0.25 }}
      >
        <span aria-hidden="true" className="h-px w-8 bg-current opacity-50 sm:w-10" />
        <span>{hero.eyebrow}</span>
        <span aria-hidden="true" className="h-px w-8 bg-current opacity-50 sm:w-10" />
      </m.p>

      <m.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.7, delay: 0.4, ease: EASE }}
        className="mb-[clamp(1rem,3svh,2.25rem)] text-pearl"
      >
        <Wordmark size="hero" />
      </m.div>

      <h1
        id="hero-title"
        aria-label={hero.titleLines.join(" ")}
        className="display-hero flex w-full max-w-[78rem] flex-col items-center lg:flex-row lg:items-baseline lg:justify-center lg:gap-[0.55em]"
      >
        <RevealText as="span" text={hero.titleLines[0]} className="block whitespace-nowrap" immediate delay={0.7} stagger={0.12} />
        {/* Same baseline, nudged a hair lower — an editorial offset, not a second heading. */}
        <RevealText
          as="span"
          text={hero.titleLines[1]}
          className="block whitespace-nowrap italic text-champagne-soft lg:relative lg:top-[0.07em]"
          immediate
          delay={1.2}
          stagger={0.12}
        />
      </h1>

      <m.div
        className="mt-[clamp(1.1rem,3.2svh,2.25rem)] flex flex-col items-center"
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.5, delay: 1.6, ease: EASE }}
      >
        <p className="lead max-w-[38rem] text-pearl/75">{hero.lead}</p>
        <div
          data-orbit-keepout
          className="mt-[clamp(1.5rem,4.2svh,2.75rem)] flex flex-col items-stretch gap-3 sm:flex-row sm:gap-4"
        >
          <ButtonLink href={localizedHref(locale, "/#begin")} surface="dark" variant="solid">
            {hero.primary}
          </ButtonLink>
          <ButtonLink href={localizedHref(locale, "/#maison")} surface="dark" variant="outline">
            {hero.secondary}
          </ButtonLink>
        </div>
      </m.div>
    </m.div>
  );
}
