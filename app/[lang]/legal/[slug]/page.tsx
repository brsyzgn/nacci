import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { getDictionary } from "@/lib/dictionary";
import { isLocale, locales } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

const slugs = ["privacy-policy", "cookie-policy", "kvkk"] as const;

export function generateStaticParams() {
  return locales.flatMap((lang) => slugs.map((slug) => ({ lang, slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/legal/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const title = dict.legal.titles[slug];
  if (!title) return {};
  const base = pageMetadata({ locale: lang, path: `/legal/${slug}`, title, description: dict.legal.placeholderText, dict });
  // Placeholder legal pages must not be indexed until the real documents are supplied.
  return { ...base, robots: { index: false, follow: true } };
}

/** `params` is runtime data under Cache Components — read it inside Suspense. */
export default function LegalPage(props: PageProps<"/[lang]/legal/[slug]">) {
  return (
    <Suspense fallback={<div aria-busy="true" className="min-h-[70svh] bg-pearl" />}>
      <LegalDocument {...props} />
    </Suspense>
  );
}

async function LegalDocument({ params }: PageProps<"/[lang]/legal/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const title = dict.legal.titles[slug];
  if (!title) notFound();
  return (
    <>
      <PageHeader eyebrow={dict.footer.legalTitle} title={title} />
      <section className="bg-pearl pb-[clamp(6rem,12vw,12rem)]">
        <div className="shell">
          <div className="max-w-2xl border border-dashed border-ink/25 p-8 md:p-12">
            <p className="label-caps mb-4 text-champagne-deep">{dict.common.placeholder}</p>
            <h2 className="display-md mb-4">{dict.legal.placeholderTitle}</h2>
            <p className="font-light text-charcoal">{dict.legal.placeholderText}</p>
          </div>
        </div>
      </section>
    </>
  );
}
