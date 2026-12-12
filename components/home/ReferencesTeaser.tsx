import Link from "next/link";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { localizedHref, type Locale } from "@/lib/i18n";
import type { ReferenceItem } from "@/types/content";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { MaskImage, Reveal, RevealText } from "@/components/ui/Reveal";
import { TextLink } from "@/components/ui/TextLink";
import { frameAspect } from "@/lib/frames";

/** Columns / offsets only — the frame ratio comes from each image's orientation. */
const layouts = [
  { col: "lg:col-span-5 lg:col-start-1", mt: "" },
  { col: "lg:col-span-3 lg:col-start-7", mt: "lg:mt-40" },
  { col: "lg:col-span-3 lg:col-start-10", mt: "lg:mt-16" },
] as const;

export function ReferencesTeaser({
  locale,
  dict,
  items,
}: {
  locale: Locale;
  dict: Dictionary;
  items: ReferenceItem[];
}) {
  const r = dict.references;
  const picks = items.filter((i) => i.featured).slice(0, 3);
  return (
    <section id="references" aria-labelledby="refs-title" className="section-y shade-b bg-pearl">
      <div className="shell">
        <div className="mb-16 grid gap-8 md:mb-24 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Eyebrow className="mb-10 text-champagne-deep">{r.eyebrow}</Eyebrow>
            <RevealText as="h2" id="refs-title" text={r.teaserTitle} className="display-xl text-balance" />
          </div>
          <Reveal className="lg:col-span-3 lg:col-start-10 lg:self-end lg:pb-3" delay={0.3}>
            <p className="lead mb-8 max-w-xs text-charcoal">{r.teaserLead}</p>
            <TextLink href={localizedHref(locale, "/references")}>{r.teaserCta}</TextLink>
          </Reveal>
        </div>

        <ul className="grid gap-12 md:grid-cols-3 lg:grid-cols-12 lg:gap-x-6">
          {picks.map((item, i) => (
            <li key={item.id} className={clsx(layouts[i].col, layouts[i].mt)}>
              <Link href={localizedHref(locale, `/references/${item.id}`)} className="group block" aria-label={`${r.view}: ${item.title[locale]} — ${item.subtitle[locale]}`}>
                <MaskImage
                  className={clsx("w-full bg-stone", frameAspect[item.layout.aspect])}
                  delay={i * 0.12}
                  scaleFrom={1.02}
                  duration={1.2}
                >
                  <div className="absolute inset-0 transition-transform duration-[1200ms] ease-luxe group-hover:scale-[1.03]">
                    <ImageSlot slot={item.imageSlot} locale={locale} sizes="(min-width:1024px) 40vw, 94vw" />
                  </div>
                </MaskImage>
                <div className="mt-5 flex items-baseline justify-between gap-4">
                  <p lang="fr" className="font-serif text-xl font-light uppercase tracking-[0.1em]">{item.title[locale]}</p>
                  <p className="label-caps text-right text-[0.62rem] text-mute">{r.filters[item.category]}</p>
                </div>
                <p className="mt-2 text-sm font-light text-charcoal">{item.subtitle[locale]}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
