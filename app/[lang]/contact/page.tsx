import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactClosing } from "@/components/contact/ContactClosing";
import { ContactHero } from "@/components/contact/ContactHero";
import { ContactProcess } from "@/components/contact/ContactProcess";
import { PrivateAppointment } from "@/components/contact/PrivateAppointment";
import { getDictionary } from "@/lib/dictionary";
import { isLocale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const m = dict.meta.pages.contact;
  return pageMetadata({ locale: lang, path: "/contact", title: m.title, description: m.description, dict });
}

/**
 * İletişim — the entrance to a private consultation.
 * Ivory hero → dark appointment → ivory process → dark closing → footer.
 */
export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      <ContactHero locale={lang} dict={dict} />
      <PrivateAppointment locale={lang} dict={dict} />
      <ContactProcess dict={dict} />
      <ContactClosing dict={dict} />
    </>
  );
}
