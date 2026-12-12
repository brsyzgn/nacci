import type { Dictionary } from "@/content/en";
import { localizedHref, type Locale } from "@/lib/i18n";
import { DiamondFigure } from "@/components/leonardo/DiamondFigure";
import { DiamondStage } from "@/components/leonardo/DiamondStage";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal, RevealText } from "@/components/ui/Reveal";

/** A separate world: dark, museum-like, a single stone shown alone. */
export function LeonardoTeaser({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { teaser, common } = dict;
  return (
    <section
      id="leonardo"
      data-tone="dark"
      aria-labelledby="teaser-title"
      className="warm-edge-t relative isolate overflow-hidden bg-night py-[clamp(6rem,12vw,12rem)] text-pearl"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_55%,rgba(216,200,164,0.10),transparent_60%)]"
      />
      <div className="shell">
        <div className="mb-10 flex items-center justify-between md:mb-0">
          <Eyebrow className="text-champagne-soft">{teaser.eyebrow}</Eyebrow>
          <span className="eyebrow hidden text-pearl/40 md:block" aria-hidden="true">
            Diamond&amp;Luxury
          </span>
        </div>

        <div className="relative grid items-center gap-12 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-5">
            <RevealText as="h2" id="teaser-title" text={teaser.title} className="display-xl text-balance" />
            <Reveal delay={0.35} className="mt-8">
              <p className="font-serif text-2xl font-light italic text-pearl/70 md:text-3xl">{teaser.line}</p>
            </Reveal>
            <Reveal delay={0.5} className="mt-12">
              <ButtonLink href={localizedHref(locale, "/leonardo-da-vinci-cut")} surface="dark" variant="outline">
                {teaser.cta}
              </ButtonLink>
            </Reveal>
          </div>

          <div className="order-1 mx-auto w-[min(78vw,34rem)] lg:order-2 lg:col-span-7 lg:w-[min(46vw,40rem)] lg:justify-self-end">
            <Reveal y={0} duration={2.2}>
              <DiamondStage>
                <DiamondFigure />
              </DiamondStage>
            </Reveal>
          </div>
        </div>

        {/* Exhibit plate */}
        <Reveal delay={0.6} className="mt-16 flex justify-start lg:justify-end">
          <div className="border border-pearl/15 px-6 py-5 text-[0.75rem] leading-relaxed tracking-[0.08em] text-pearl/55">
            <p className="label-caps text-pearl/80">{teaser.title}</p>
            <p>Diamond&amp;Luxury</p>
            <p className="mt-2 italic">{common.toBeSupplied}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
