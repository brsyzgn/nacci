import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RequestSection } from "@/components/bespoke/RequestSection";
import { BespokeIntro } from "@/components/home/BespokeIntro";
import { BespokeJourney } from "@/components/home/BespokeJourney";
import { Craftsmanship } from "@/components/home/Craftsmanship";
import { FinalCta } from "@/components/home/FinalCta";
import { LuxuryHero } from "@/components/hero/LuxuryHero";
import { InspirationInvite } from "@/components/home/InspirationInvite";
import { LeonardoTeaser } from "@/components/home/LeonardoTeaser";
import { Maison } from "@/components/home/Maison";
import { ReferencesTeaser } from "@/components/home/ReferencesTeaser";
import { JsonLd } from "@/components/ui/JsonLd";
import { getReferences } from "@/lib/content";
import { getDictionary } from "@/lib/dictionary";
import { isLocale, localizedHref } from "@/lib/i18n";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return pageMetadata({ locale: lang, path: "/", description: dict.meta.description, dict });
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const references = await getReferences();

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: site.name,
            url: absoluteUrl(lang),
            description: dict.meta.description,
            ...(site.instagram ? { sameAs: [site.instagram] } : {}),
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: site.name,
            url: absoluteUrl(lang),
            inLanguage: lang,
          },
        ]}
      />
      <LuxuryHero locale={lang} dict={dict} />
      <BespokeIntro locale={lang} dict={dict} />
      <InspirationInvite locale={lang} dict={dict} />
      <BespokeJourney locale={lang} dict={dict} />
      <RequestSection locale={lang} dict={dict} />
      <ReferencesTeaser locale={lang} dict={dict} items={references} />
      <LeonardoTeaser locale={lang} dict={dict} />
      <Craftsmanship locale={lang} dict={dict} />
      <Maison locale={lang} dict={dict} />
      <FinalCta locale={lang} dict={dict} href={localizedHref(lang, "/#begin")} />
    </>
  );
}
