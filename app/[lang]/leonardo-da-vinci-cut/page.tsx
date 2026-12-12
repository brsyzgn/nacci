import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DiamondAnatomy } from "@/components/leonardo/DiamondAnatomy";
import { LeonardoHero } from "@/components/leonardo/LeonardoHero";
import { LeonardoStory } from "@/components/leonardo/LeonardoStory";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { JsonLd } from "@/components/ui/JsonLd";
import { Reveal, RevealText } from "@/components/ui/Reveal";
import { getLeonardoContent } from "@/lib/content";
import { getDictionary } from "@/lib/dictionary";
import { isLocale, localizedHref } from "@/lib/i18n";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/leonardo-da-vinci-cut">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const m = dict.meta.pages.leonardo;
  return pageMetadata({ locale: lang, path: "/leonardo-da-vinci-cut", title: m.title, description: m.description, dict });
}

export default async function LeonardoPage({ params }: PageProps<"/[lang]/leonardo-da-vinci-cut">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const content = await getLeonardoContent();
  const l = dict.leonardo;

  return (
    <div className="bg-night text-pearl">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: dict.meta.siteName, item: absoluteUrl(lang) },
            { "@type": "ListItem", position: 2, name: l.title, item: absoluteUrl(lang, "/leonardo-da-vinci-cut") },
          ],
        }}
      />

      {/* Exhibition entrance — dark, cinematic; the stone turns on its own axis */}
      <LeonardoHero l={l} />

      {/* The technical story — ivory, editorial */}
      <LeonardoStory dict={dict} />

      <div data-tone="dark" className="warm-edge-t relative bg-night text-pearl">
        {/* Interactive anatomy */}
        <section aria-labelledby="anatomy-title" className="relative border-y border-pearl/10 bg-night-soft/60 py-[clamp(5rem,10vw,10rem)]">
          <div className="shell">
            <div className="mb-14 md:mb-20">
              <Eyebrow className="mb-8 text-champagne-soft">{l.anatomy.eyebrow}</Eyebrow>
              <RevealText as="h2" id="anatomy-title" text={l.anatomy.title} className="display-lg" />
            </div>
            <DiamondAnatomy dict={dict} />
          </div>
        </section>

        {/* Chapters — structured for future verified content */}
        <section aria-labelledby="chapters-title" className="relative py-[clamp(5rem,10vw,10rem)]">
          <div className="shell">
            <RevealText as="h2" id="chapters-title" text={l.sectionsTitle} className="display-lg mb-16 max-w-3xl text-balance md:mb-24" />
            <ol className="border-b border-pearl/15">
              {l.sections.map((section) => {
                const entry = content.find((c) => c.id === section.id);
                const body = entry?.verified && entry.body ? entry.body[lang] : null;
                return (
                  <Reveal as="li" key={section.id} className="grid gap-6 border-t border-pearl/15 py-10 md:py-14 lg:grid-cols-12 lg:gap-10">
                    <p className="font-serif text-4xl font-light italic text-champagne-soft lg:col-span-1 lg:text-5xl">{section.no}</p>
                    <h3 className="display-md lg:col-span-4">{section.title}</h3>
                    <div className="lg:col-span-6 lg:col-start-7">
                      {body ? (
                        <>
                          <p className="lead text-pearl/80">{body}</p>
                          {entry && entry.facts.length ? (
                            <dl className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                              {entry.facts.map((f) => (
                                <div key={f.label.en} className="border-b border-pearl/15 pb-3">
                                  <dt className="label-caps mb-1 text-[0.65rem] text-pearl/50">{f.label[lang]}</dt>
                                  <dd className="font-serif text-xl">{f.value}</dd>
                                </div>
                              ))}
                            </dl>
                          ) : null}
                        </>
                      ) : (
                        <p className="font-light text-pearl/55">{section.prompt}</p>
                      )}
                    </div>
                  </Reveal>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Closing */}
        <section className="relative py-[clamp(6rem,12vw,12rem)] text-center">
          <div className="shell">
            <RevealText as="h2" text={l.cta.title} className="display-lg mx-auto mb-12 max-w-4xl text-balance" />
            <Reveal delay={0.3} className="flex justify-center">
              <ButtonLink href={localizedHref(lang, "/bespoke#begin")} surface="dark" variant="solid">
                {l.cta.button}
              </ButtonLink>
            </Reveal>
          </div>
        </section>
      </div>
    </div>
  );
}
