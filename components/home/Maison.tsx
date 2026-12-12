import type { Dictionary } from "@/content/en";
import type { Locale } from "@/lib/i18n";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { getImageSlot } from "@/data/images";
import { MaskImage, Reveal, RevealText } from "@/components/ui/Reveal";

export function Maison({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const { maison } = dict;
  const portrait = getImageSlot("maison.portrait");
  return (
    <section id="maison" aria-labelledby="maison-title" className="section-y shade-t shade-b relative overflow-hidden bg-ivory">
      <div className="shell grid gap-16 lg:grid-cols-12 lg:gap-10">
        {/* Imagery — the atelier */}
        <div className="relative lg:col-span-5">
          <figure className="flex h-full flex-col">
            <MaskImage className="aspect-[3/4] w-full bg-night lg:aspect-auto lg:min-h-[32rem] lg:flex-1" from="top" scaleFrom={1.02} duration={1.3}>
              <div className="absolute inset-0 transition-transform duration-[1200ms] ease-luxe hover:scale-[1.03]">
                <ImageSlot slot="maison.portrait" locale={locale} sizes="(min-width:1024px) 40vw, 94vw" />
              </div>
            </MaskImage>
            <figcaption className="label-caps mt-4 text-[0.62rem] text-mute">{portrait.caption?.[locale]}</figcaption>
          </figure>
        </div>

        {/* Text */}
        <div className="lg:col-span-6 lg:col-start-7">
          <Eyebrow className="mb-10 text-champagne-deep">{maison.eyebrow}</Eyebrow>
          <RevealText as="h2" id="maison-title" text={maison.title} className="display-lg mb-8 text-balance" />
          <Reveal delay={0.2}>
            <p className="lead mb-14 max-w-lg text-charcoal">{maison.lead}</p>
          </Reveal>

          <ol className="mb-16">
            {maison.principles.map((p, i) => (
              <Reveal as="li" key={p.title} delay={i * 0.05} className="hairline-t grid gap-2 py-5 md:grid-cols-[14rem_1fr] md:gap-8">
                <h3 className="label-caps pt-1 text-ink">
                  <span className="mr-3 text-champagne-deep tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  {p.title}
                </h3>
                <p className="font-light text-charcoal">{p.text}</p>
              </Reveal>
            ))}
            <li className="hairline-t" aria-hidden="true" />
          </ol>
        </div>
      </div>
    </section>
  );
}
