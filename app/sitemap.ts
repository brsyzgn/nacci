import type { MetadataRoute } from "next";
import { getReferences } from "@/lib/content";
import { isIndexable, locales } from "@/lib/i18n";
import { absoluteUrl, languageAlternates } from "@/lib/seo";

/**
 * Indexable static pages. `/collections` is intentionally absent while it is
 * only a placeholder structure (the page itself is noindex).
 */
const paths = ["/", "/bespoke", "/leonardo-da-vinci-cut", "/references", "/contact"];

/**
 * Only locales whose copy has been reviewed are listed (see lib/i18n.ts).
 * Legal placeholder pages and demonstration references are intentionally
 * excluded until real documents / approved pieces exist.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const live = locales.filter(isIndexable);
  const references = await getReferences();
  const allPaths = [...paths, ...references.filter((r) => !r.placeholder).map((r) => `/references/${r.id}`)];

  return live.flatMap((locale) =>
    allPaths.map((path) => ({
      url: absoluteUrl(locale, path),
      changeFrequency: path === "/" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "/" ? 1 : path === "/bespoke" ? 0.9 : 0.7,
      alternates: {
        languages: Object.fromEntries(Object.entries(languageAlternates(path)).filter(([k]) => k === "x-default" || live.includes(k as (typeof locales)[number]))),
      },
    })),
  );
}
