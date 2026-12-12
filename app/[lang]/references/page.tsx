import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FinalCta } from "@/components/home/FinalCta";
import { PageHeader } from "@/components/layout/PageHeader";
import { ReferencesGallery } from "@/components/references/ReferencesGallery";
import { getReferences } from "@/lib/content";
import { getDictionary } from "@/lib/dictionary";
import { isLocale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/references">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const m = dict.meta.pages.references;
  return pageMetadata({ locale: lang, path: "/references", title: m.title, description: m.description, dict });
}

export default async function ReferencesPage({ params }: PageProps<"/[lang]/references">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const items = await getReferences();
  const hasPlaceholders = items.some((i) => i.placeholder);
  return (
    <>
      <PageHeader eyebrow={dict.references.eyebrow} title={dict.references.title} lead={dict.references.lead} />
      <section className="bg-pearl pb-[clamp(6rem,12vw,12rem)] pt-6">
        <div className="shell">
          {hasPlaceholders && site.showImageBriefs ? (
            <p className="mb-10 max-w-xl border-l border-champagne pl-5 text-sm font-light italic text-mute">
              {dict.common.placeholder} — {dict.references.placeholderNotice}
            </p>
          ) : null}
          <ReferencesGallery locale={lang} dict={dict} items={items} />
        </div>
      </section>
      <FinalCta locale={lang} dict={dict} />
    </>
  );
}
