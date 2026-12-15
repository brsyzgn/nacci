import type { Dictionary } from "@/content/en";
import { getImageSlot } from "@/data/images";
import { localizedHref, type Locale } from "@/lib/i18n";
import { FacetBeam } from "@/components/home/FacetBeam";
import { ButtonLink } from "@/components/ui/Button";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { Reveal, RevealText } from "@/components/ui/Reveal";

export function FinalCta({
  locale,
  dict,
  href,
}: {
  locale: Locale;
  dict: Dictionary;
  /** Defaults to the dedicated bespoke request page. */
  href?: string;
}) {
  const { finalCta } = dict;
  const field = getImageSlot("final.cta");
  return (
    <section
      data-tone="dark"
      aria-labelledby="final-title"
      className="warm-edge-t relative isolate flex min-h-[92svh] items-end overflow-hidden bg-night text-pearl"
    >
      <div className="absolute inset-0 -z-20">
        <ImageSlot slot="final.cta" locale={locale} sizes="100vw" animated />
      </div>
      {field.src ? null : <FacetBeam seed={field.seed} tone={field.tone} />}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-night/85 via-night/40 to-night/10" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-night/70 via-transparent to-night/30" />

      <div className="shell w-full pb-[clamp(4rem,9vw,8rem)] pt-40">
        <h2 id="final-title" aria-label={finalCta.titleLines.join(" ")} className="display-xl max-w-[18ch]">
          <RevealText as="span" text={finalCta.titleLines[0]} className="block" />
          <RevealText as="span" text={finalCta.titleLines[1]} className="block italic text-champagne-soft" delay={0.5} />
        </h2>
        <Reveal delay={0.55} className="mt-8 max-w-md">
          <p className="lead text-pearl/75">{finalCta.lead}</p>
        </Reveal>
        <Reveal delay={0.7} className="mt-12 flex flex-col gap-4 sm:flex-row">
          <ButtonLink href={href ?? localizedHref(locale, "/bespoke#begin")} surface="dark" variant="solid">
            {finalCta.cta}
          </ButtonLink>
          <ButtonLink href={localizedHref(locale, "/contact#appointment")} surface="dark" variant="outline">
            {finalCta.secondary}
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
