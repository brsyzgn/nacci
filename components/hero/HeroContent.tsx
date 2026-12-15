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
      className="relative z-50 flex w-full flex-col items-center px-5 pb-6 pt-[calc(var(--header-h)+4.5rem)] text-center min-[700px]:px-12 min-[700px]:pb-[6svh] min-[700px]:pt-[calc(var(--header-h)+3.25rem)] min-[1100px]:pb-[11svh] min-[1100px]:pt-[calc(var(--header-h)+1rem)]"
    >
      {/* The oval closes on this statement. Lead and buttons sit below the ring on smaller screens. */}
      <div
        data-orbit-copy
        className="flex w-max max-w-[15.25rem] flex-col items-center min-[700px]:max-w-[22rem] min-[1100px]:w-full min-[1100px]:max-w-none"
      >
        <m.p
          data-orbit-ceiling
          className="eyebrow mb-2 flex items-center gap-2 whitespace-nowrap text-champagne-soft max-[699px]:!text-[0.58rem] max-[699px]:!tracking-[0.11em] min-[700px]:mb-[clamp(0.75rem,2.4svh,1.5rem)] min-[700px]:gap-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.6, delay: 0.25 }}
        >
          <span aria-hidden="true" className="h-px w-2 bg-current opacity-50 min-[700px]:w-8 min-[1100px]:w-10" />
          <span>{hero.eyebrow}</span>
          <span aria-hidden="true" className="h-px w-2 bg-current opacity-50 min-[700px]:w-8 min-[1100px]:w-10" />
        </m.p>

        <m.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.7, delay: 0.4, ease: EASE }}
          className="mb-3 text-pearl min-[700px]:mb-[clamp(1rem,3svh,2.25rem)]"
        >
          <Wordmark size="hero" className="max-[699px]:!text-[0.72rem] max-[699px]:!tracking-[0.24em]" />
        </m.div>

        <h1
          id="hero-title"
          aria-label={hero.titleLines.join(" ")}
          className="display-hero flex w-auto max-w-[78rem] flex-col items-center min-[1100px]:w-full lg:flex-row lg:items-baseline lg:justify-center lg:gap-[0.55em]"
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

        <p className="lead mt-[clamp(1.1rem,3.2svh,2.25rem)] hidden max-w-[38rem] text-pearl/75 min-[1100px]:block">{hero.lead}</p>
      </div>

      <div
        data-orbit-keepout
        className="mt-[9.5rem] flex w-full max-w-[17.25rem] flex-col items-center min-[700px]:mt-[8.5rem] min-[700px]:max-w-[36rem] min-[1100px]:mt-[clamp(1.5rem,4.2svh,2.75rem)] min-[1100px]:w-auto min-[1100px]:max-w-none"
      >
        <p className="mb-4 max-w-[16rem] text-center text-[0.8125rem] font-light leading-[1.55] text-pearl/70 min-[700px]:mb-6 min-[700px]:max-w-[32rem] min-[700px]:text-[1rem] min-[1100px]:hidden">
          {hero.lead}
        </p>
        <div className="flex w-full flex-col items-stretch gap-2.5 min-[700px]:w-auto min-[700px]:flex-row min-[700px]:gap-4">
          <ButtonLink
            href={localizedHref(locale, "/#begin")}
            surface="dark"
            variant="solid"
            className="max-[699px]:!min-h-12 max-[699px]:!gap-2.5 max-[699px]:!px-5 max-[699px]:!text-[0.6875rem] max-[699px]:!tracking-[0.14em]"
          >
            {hero.primary}
          </ButtonLink>
          <ButtonLink
            href={localizedHref(locale, "/#maison")}
            surface="dark"
            variant="outline"
            className="max-[699px]:!min-h-12 max-[699px]:!gap-2.5 max-[699px]:!px-5 max-[699px]:!text-[0.6875rem] max-[699px]:!tracking-[0.14em]"
          >
            {hero.secondary}
          </ButtonLink>
        </div>
      </div>
    </m.div>
  );
}
