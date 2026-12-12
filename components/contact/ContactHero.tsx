import type { Dictionary } from "@/content/en";
import type { Locale } from "@/lib/i18n";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { MaskImage, Reveal, RevealText } from "@/components/ui/Reveal";

/** Opening of İletişim: one controlled statement, one primary action, one atelier image. */
export function ContactHero({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { hero } = dict.contact;
  return (
    <header className="relative bg-pearl pt-[calc(var(--header-h)+clamp(2.5rem,5vw,4.5rem))]">
      <div className="shell grid gap-10 pb-[clamp(4rem,8vw,8rem)] lg:grid-cols-12 lg:items-stretch lg:gap-x-8 lg:gap-y-0">
        <div className="flex flex-col justify-center lg:col-span-6 lg:py-6 xl:col-span-6">
          <Eyebrow className="mb-8 text-champagne-deep md:mb-10">{hero.eyebrow}</Eyebrow>

          <h1 aria-label={hero.title.join(" ")} className="font-serif text-[clamp(2.4rem,4.7vw,4.5rem)] font-light leading-[1.04] tracking-[-0.018em] text-balance">
            <RevealText as="span" text={hero.title[0]} immediate className="block" />
            <RevealText as="span" text={hero.title[1]} immediate delay={0.35} className="block text-ink/80" />
          </h1>

          <Reveal delay={0.7} className="mt-8 max-w-md md:mt-10">
            <p className="lead text-charcoal">{hero.lead}</p>
          </Reveal>

          <Reveal delay={0.9} className="mt-10 md:mt-12">
            <ButtonLink href="#appointment">{hero.cta}</ButtonLink>
          </Reveal>
        </div>

        <div className="lg:col-span-5 lg:col-start-8">
          <MaskImage
            from="top"
            scaleFrom={1.06}
            className="group aspect-[4/5] w-full bg-night sm:aspect-[16/11] lg:aspect-auto lg:h-[clamp(26rem,64vh,41rem)]"
          >
            <ImageSlot
              slot="contact.hero"
              locale={locale}
              priority
              sizes="(min-width:1024px) 42vw, 92vw"
              imageClassName="transition-transform duration-[1600ms] ease-luxe group-hover:scale-[1.025]"
            />
            <span aria-hidden="true" className="pointer-events-none absolute inset-3 border border-champagne-soft/25 md:inset-4" />
          </MaskImage>
        </div>
      </div>
    </header>
  );
}
