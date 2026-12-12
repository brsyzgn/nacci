import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RequestSection } from "@/components/bespoke/RequestSection";
import { BespokeJourney } from "@/components/home/BespokeJourney";
import { Craftsmanship } from "@/components/home/Craftsmanship";
import { PageHeader } from "@/components/layout/PageHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { getDictionary } from "@/lib/dictionary";
import { isLocale } from "@/lib/i18n";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/bespoke">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const m = dict.meta.pages.bespoke;
  return pageMetadata({ locale: lang, path: "/bespoke", title: m.title, description: m.description, dict });
}

export default async function BespokePage({ params }: PageProps<"/[lang]/bespoke">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: dict.meta.siteName, item: absoluteUrl(lang) },
            { "@type": "ListItem", position: 2, name: dict.meta.pages.bespoke.title, item: absoluteUrl(lang, "/bespoke") },
          ],
        }}
      />
      <PageHeader tone="dark" seed={29} eyebrow={dict.intro.eyebrow} title={dict.intro.title} lead={dict.intro.lead} />
      <BespokeJourney locale={lang} dict={dict} />
      <RequestSection locale={lang} dict={dict} />
      <Craftsmanship locale={lang} dict={dict} />
    </>
  );
}
