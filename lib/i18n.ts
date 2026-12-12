/**
 * Locale configuration.
 *
 * Adding a locale = add it to `locales`, create `content/<locale>.ts` typed as
 * `Dictionary`, register it in `getDictionary`, and set its review status.
 *
 * Luxury copy is NEVER machine-translated and published unreviewed. A locale
 * with status "draft" renders (so layout/UX can be reviewed) but is excluded
 * from the sitemap and served with `noindex` until an editor signs it off.
 */
export const locales = ["en", "tr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeStatus: Record<Locale, "reviewed" | "draft"> = {
  en: "reviewed",
  tr: "draft", // Turkish copy is an editorial draft — set to "reviewed" after sign-off.
};

export const localeLabels: Record<Locale, { short: string; name: string }> = {
  en: { short: "EN", name: "English" },
  tr: { short: "TR", name: "Türkçe" },
};

export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function isIndexable(locale: Locale): boolean {
  return localeStatus[locale] === "reviewed";
}

/** Routes that exist under /[lang]. Slugs are shared across locales for now. */
export type AppPath =
  | "/"
  | "/bespoke"
  | "/collections"
  | "/leonardo-da-vinci-cut"
  | "/references"
  | "/contact"
  | `/legal/${string}`;

export function localizedHref(locale: Locale, path: string = "/"): string {
  if (path === "/") return `/${locale}`;
  if (path.startsWith("/#")) return `/${locale}${path.slice(1)}`;
  return `/${locale}${path.startsWith("/") ? path : `/${path}`}`;
}

export function pickLocaleFromHeader(header: string | null): Locale {
  if (!header) return defaultLocale;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number.parseFloat(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return defaultLocale;
}
