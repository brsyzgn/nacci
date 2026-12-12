import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import clsx from "clsx";
import { JourneyVisual, type VisualKind } from "@/components/bespoke/JourneyVisual";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { JsonLd } from "@/components/ui/JsonLd";
import { MaskImage, Reveal, RevealText } from "@/components/ui/Reveal";
import { getReferences } from "@/lib/content";
import { getDictionary } from "@/lib/dictionary";
import { isLocale, localizedHref, locales } from "@/lib/i18n";
import { fixedAspect } from "@/lib/frames";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import type { ReferenceItem, ReferenceStory } from "@/types/content";

type StoryKey = keyof Omit<ReferenceStory, "materials" | "stone">;

/** Illustrative visual per chapter — used only for placeholder entries. */
const illustration: Record<StoryKey, VisualKind> = {
  inspiration: "inspiration",
  design: "design",
  material: "stone",
  craft: "craft",
  final: "reveal",
};

export async function generateStaticParams() {
  const items = await getReferences();
  return locales.flatMap((lang) => items.map((item) => ({ lang, id: item.id })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/references/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  if (!isLocale(lang)) return {};
  const [dict, items] = await Promise.all([getDictionary(lang), getReferences()]);
  const item = items.find((i) => i.id === id);
  if (!item) return {};
  const base = pageMetadata({
    locale: lang,
    path: `/references/${id}`,
    title: item.title[lang],
    description: item.description[lang] ?? dict.references.lead,
    dict,
  });
  // Demonstration entries must never be indexed as if they were real work.
  return item.placeholder ? { ...base, robots: { index: false, follow: true } } : base;
}

function storyText(item: ReferenceItem, key: StoryKey, lang: "en" | "tr"): string | null {
  return item.story?.[key]?.[lang] ?? null;
}

/**
 * `params` is runtime data under Cache Components, so it is read inside a
 * Suspense boundary: the shell is instant, the story streams in.
 */
export default function ReferenceDetailPage(props: PageProps<"/[lang]/references/[id]">) {
  return (
    <Suspense fallback={<div aria-busy="true" className="min-h-[90svh] bg-pearl" />}>
      <ReferenceDetail {...props} />
    </Suspense>
  );
}

async function ReferenceDetail({ params }: PageProps<"/[lang]/references/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const [dict, items] = await Promise.all([getDictionary(lang), getReferences()]);
  const index = items.findIndex((i) => i.id === id);
  if (index === -1) notFound();

  const item = items[index];
  const next = items[(index + 1) % items.length];
  const r = dict.references;
  const d = r.detail;

  const meta: { label: string; value: string | null }[] = [
    { label: d.category, value: r.filters[item.category] },
    { label: r.year, value: item.year ? String(item.year) : null },
    { label: d.materials, value: item.story?.materials?.[lang] ?? null },
    { label: d.stone, value: item.story?.stone?.[lang] ?? null },
  ];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: dict.meta.siteName, item: absoluteUrl(lang) },
            { "@type": "ListItem", position: 2, name: dict.meta.pages.references.title, item: absoluteUrl(lang, "/references") },
            { "@type": "ListItem", position: 3, name: item.title[lang], item: absoluteUrl(lang, `/references/${item.id}`) },
          ],
        }}
      />

      {/* Opening */}
      <header className="bg-pearl pt-[calc(var(--header-h)+clamp(4rem,8vw,7rem))]">
        <div className="shell">
          <Link href={localizedHref(lang, "/references")} className="label-caps link-line mb-12 inline-flex items-center gap-3 text-mute hover:text-ink">
            <span aria-hidden="true">←</span>
            {d.back}
          </Link>
          <Eyebrow className="mb-8 text-champagne-deep">{r.filters[item.category]}</Eyebrow>
          <RevealText as="h1" lang="fr" text={item.title[lang]} immediate className="display-xl max-w-5xl text-balance uppercase tracking-[0.06em]" />
          <p className="mt-6 text-xl font-light text-charcoal">{item.subtitle[lang]}</p>

          <dl className="hairline-b mt-16 grid grid-cols-2 gap-x-8 md:grid-cols-4">
            {meta.map((m) => (
              <div key={m.label} className="hairline-t py-5">
                <dt className="label-caps mb-2 text-mute">{m.label}</dt>
                <dd className={clsx(m.value ? "font-serif text-xl" : "text-sm font-light italic text-mute")}>
                  {m.value ?? "—"}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {/* Final piece — hero */}
      <section aria-label={item.title[lang]} className="bg-pearl pb-[clamp(5rem,9vw,9rem)] pt-10 md:pt-14">
        <div className="shell">
          {/* The hero keeps the master's own ratio — the piece is never re-cropped. */}
          <div className="grid items-end gap-10 lg:grid-cols-12 lg:gap-8">
            <MaskImage
              className={clsx(
                "w-full bg-stone",
                fixedAspect[item.layout.aspect],
                item.layout.aspect === "landscape" ? "lg:col-span-12" : "mx-auto max-w-xl lg:col-span-6 lg:col-start-1 lg:max-w-none",
              )}
              scaleFrom={1.02}
              duration={1.3}
            >
              <ImageSlot slot={item.imageSlot} locale={lang} sizes="(min-width:1536px) 1400px, (min-width:1024px) 58vw, 94vw" priority compact={false} />
            </MaskImage>
            {item.description[lang] ? (
              <p
                className={clsx(
                  "lead max-w-xl text-charcoal",
                  item.layout.aspect === "landscape" ? "lg:col-span-12 md:ml-auto" : "lg:col-span-4 lg:col-start-9",
                )}
              >
                {item.description[lang]}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* The story */}
      <section aria-labelledby="story-title" className="relative bg-ivory py-[clamp(5rem,10vw,10rem)]">
        <div className="shell">
          <h2 id="story-title" className="label-caps mb-6 text-champagne-deep">
            {d.storyLabel}
          </h2>
          {item.placeholder ? (
            <p className="mb-16 max-w-xl border-l border-champagne pl-5 text-sm font-light italic text-mute md:mb-24">
              {dict.common.placeholder} — {d.placeholderNotice}
            </p>
          ) : null}

          <ol className="space-y-[clamp(5rem,10vw,10rem)]">
            {d.sections.map((section, i) => {
              const key = section.id as StoryKey;
              const text = storyText(item, key, lang);
              const imageSlot = item.storyImages?.[key];
              const showVisual = Boolean(imageSlot) || item.placeholder;
              const flip = i % 2 === 1;
              return (
                <li key={section.id} className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
                  {showVisual ? (
                    <MaskImage
                      className={clsx(
                        "aspect-[4/5] w-full bg-night lg:col-span-5",
                        flip ? "lg:col-start-8 lg:order-2" : "lg:col-start-1",
                      )}
                      from={flip ? "right" : "left"}
                    >
                      {imageSlot ? (
                        <ImageSlot slot={imageSlot} locale={lang} sizes="(min-width:1024px) 40vw, 94vw" />
                      ) : (
                        <JourneyVisual kind={illustration[key]} locale={lang} sizes="(min-width:1024px) 40vw, 94vw" />
                      )}
                    </MaskImage>
                  ) : null}

                  <Reveal
                    className={clsx(
                      showVisual ? "lg:col-span-5" : "lg:col-span-8 lg:col-start-3",
                      showVisual && (flip ? "lg:col-start-2 lg:order-1" : "lg:col-start-8"),
                    )}
                  >
                    <p className="mb-6 flex items-center gap-4 text-champagne-deep">
                      <span className="font-serif text-5xl font-light italic text-ink">{section.no}</span>
                      <span aria-hidden="true" className="h-px w-12 bg-current opacity-50" />
                    </p>
                    <h3 className="display-lg mb-6">{section.title}</h3>
                    {text ? (
                      <p className="max-w-md text-[1.0625rem] font-light leading-relaxed text-charcoal">{text}</p>
                    ) : null}
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Close: imagine your own + next piece */}
      <section data-tone="dark" aria-labelledby="ref-cta" className="bg-night py-[clamp(5rem,10vw,10rem)] text-pearl">
        <div className="shell grid gap-16 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <RevealText as="h2" id="ref-cta" text={d.cta.title} className="display-xl text-balance" />
            <Reveal delay={0.3} className="mt-8 max-w-sm">
              <p className="lead text-pearl/70">{d.cta.text}</p>
            </Reveal>
            <Reveal delay={0.45} className="mt-12">
              <ButtonLink href={localizedHref(lang, "/bespoke#begin")} surface="dark" variant="solid">
                {d.cta.button}
              </ButtonLink>
            </Reveal>
          </div>

          {next.id !== item.id ? (
            <Reveal className="lg:col-span-4 lg:col-start-9">
              <Link href={localizedHref(lang, `/references/${next.id}`)} className="group block">
                <p className="label-caps mb-5 text-champagne-soft">{d.next}</p>
                <div className={clsx("relative w-full overflow-hidden bg-night-soft", fixedAspect[next.layout.aspect], next.layout.aspect === "tall" && "max-w-[18rem]")}>
                  <div className="absolute inset-0 transition-transform duration-[1200ms] ease-luxe group-hover:scale-[1.03]">
                    <ImageSlot slot={next.imageSlot} locale={lang} sizes="(min-width:1024px) 30vw, 90vw" compact={false} />
                  </div>
                </div>
                <p lang="fr" className="display-md mt-5 uppercase tracking-[0.08em]">
                  <span className="link-line">{next.title[lang]}</span>
                </p>
                <p className="mt-2 text-sm font-light text-pearl/65">{next.subtitle[lang]}</p>
              </Link>
            </Reveal>
          ) : null}
        </div>
      </section>
    </>
  );
}
