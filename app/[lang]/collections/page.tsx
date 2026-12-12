import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { MaskImage, Reveal } from "@/components/ui/Reveal";
import { FinalCta } from "@/components/home/FinalCta";
import { getDictionary } from "@/lib/dictionary";
import { isLocale, localizedHref } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/collections">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const m = dict.meta.pages.collections;
  const base = pageMetadata({ locale: lang, path: "/collections", title: m.title, description: m.description, dict });
  // Placeholder collection structure — keep out of search results until real collections exist.
  return { ...base, robots: { index: false, follow: true } };
}

const offsets = ["", "lg:mt-32", "lg:mt-12"];

export default async function CollectionsPage({ params }: PageProps<"/[lang]/collections">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const c = dict.collections;
  return (
    <>
      <PageHeader eyebrow={c.eyebrow} title={c.title} lead={c.lead} />
      <section className="bg-pearl pb-[clamp(6rem,12vw,12rem)]">
        <div className="shell">
          <p className="mb-14 max-w-xl border-l border-champagne pl-5 text-sm font-light italic text-mute">
            {dict.common.placeholder} — {c.placeholderNotice}
          </p>
          <ul className="grid gap-14 md:grid-cols-3 md:gap-8">
            {c.items.map((item, i) => (
              <li key={item.id} className={offsets[i]}>
                <MaskImage className="aspect-[4/5] w-full bg-stone" delay={i * 0.12}>
                  <ImageSlot slot={`collection.${i + 1}`} locale={lang} sizes="(min-width:768px) 33vw, 90vw" />
                </MaskImage>
                <Reveal className="mt-6">
                  <h2 className="display-md">{item.title}</h2>
                  <p className="mt-2 text-sm font-light italic text-mute">{item.note}</p>
                </Reveal>
              </li>
            ))}
          </ul>
          <div className="mt-20 flex justify-center">
            <ButtonLink href={localizedHref(lang, "/bespoke#begin")}>{c.cta}</ButtonLink>
          </div>
        </div>
      </section>
      <FinalCta locale={lang} dict={dict} />
    </>
  );
}
