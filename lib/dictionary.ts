import "server-only";
import type { Dictionary } from "@/content/en";
import type { Locale } from "./i18n";

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("@/content/en").then((m) => m.default),
  tr: () => import("@/content/tr").then((m) => m.default),
};

export async function getDictionary(locale: Locale): Promise<Dictionary> {
  return loaders[locale]();
}
