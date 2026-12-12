import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import "../globals.css";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { HashScroll } from "@/components/layout/HashScroll";
import { HeaderFallback } from "@/components/layout/HeaderFallback";
import { Providers } from "@/components/ui/Providers";
import { getDictionary } from "@/lib/dictionary";
import { isIndexable, isLocale, locales } from "@/lib/i18n";
import { site } from "@/lib/site";

const serif = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const sans = Jost({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jost",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#fbf9f5",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    metadataBase: new URL(site.url),
    title: { default: dict.meta.defaultTitle, template: dict.meta.titleTemplate },
    description: dict.meta.description,
    applicationName: site.name,
    robots: isIndexable(lang) ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <html lang={lang} data-scroll-behavior="smooth" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <Providers>
          <a
            href="#main"
            className="label-caps fixed left-4 top-4 z-[100] -translate-y-20 bg-ink px-5 py-3 text-pearl transition-transform focus:translate-y-0"
          >
            {dict.common.skip}
          </a>
          <Suspense fallback={<HeaderFallback locale={lang} />}>
            <Header locale={lang} nav={dict.nav} instagramUrl={site.instagram} />
          </Suspense>
          <Suspense fallback={null}>
            <HashScroll />
          </Suspense>
          <main id="main">{children}</main>
          <Footer locale={lang} dict={dict} />
        </Providers>
      </body>
    </html>
  );
}
