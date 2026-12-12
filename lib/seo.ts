import type { Metadata } from "next";
import type { Dictionary } from "@/content/en";
import { isIndexable, locales, type Locale } from "./i18n";
import { site } from "./site";

const ogLocale: Record<Locale, string> = { en: "en_US", tr: "tr_TR" };

export function absoluteUrl(locale: Locale, path = "/"): string {
  const clean = path === "/" ? "" : path;
  return `${site.url}/${locale}${clean}`;
}

export function languageAlternates(path = "/"): Record<string, string> {
  const entries = locales.map((l) => [l, absoluteUrl(l, path)] as const);
  return { ...Object.fromEntries(entries), "x-default": absoluteUrl("en", path) };
}

interface PageMetaInput {
  locale: Locale;
  path: string;
  title?: string;
  description: string;
  dict: Dictionary;
}

export function pageMetadata({ locale, path, title, description, dict }: PageMetaInput): Metadata {
  const url = absoluteUrl(locale, path);
  const fullTitle = title ? dict.meta.titleTemplate.replace("%s", title) : dict.meta.defaultTitle;
  return {
    title: title ?? { absolute: dict.meta.defaultTitle },
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    robots: isIndexable(locale) ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: site.name,
      title: fullTitle,
      description,
      url,
      locale: ogLocale[locale],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description },
  };
}
