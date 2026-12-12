import type { ReferenceItem } from "@/types/content";

/**
 * REFERENCES — the portfolio. Editorial names + subtitles only: no carat,
 * clarity, certification or material claims unless verified by the maison.
 *
 * Entries stay `placeholder: true` (noindex, excluded from the sitemap, story
 * "awaiting") until each piece is confirmed by the maison. Imagery is wired
 * through `imageSlot` → data/images.ts; the layout ratio of every entry matches
 * its master image in docs/IMAGE_ASSETS.md.
 *
 * `featured` entries (max 3, tall + square + portrait) appear on the home
 * teaser in this order of listing.
 */
export const references: ReferenceItem[] = [
  {
    id: "celeste",
    imageSlot: "ref.celeste",
    category: "bespoke",
    year: null,
    title: { en: "Celeste", tr: "Celeste" },
    subtitle: { en: "Oval-cut diamond ring", tr: "Oval kesim pırlanta yüzük" },
    description: { en: null, tr: null },
    placeholder: true,
    featured: true,
    layout: { aspect: "tall", span: 5, start: 1, offset: "none" },
  },
  {
    id: "eclat",
    imageSlot: "ref.eclat",
    category: "private",
    year: null,
    title: { en: "Éclat", tr: "Éclat" },
    subtitle: { en: "Emerald-cut diamond ring", tr: "Zümrüt kesim pırlanta yüzük" },
    description: { en: null, tr: null },
    placeholder: true,
    featured: true,
    layout: { aspect: "square", span: 4, start: 7, offset: "lg" },
  },
  {
    id: "aurore",
    imageSlot: "ref.aurore",
    category: "signature",
    year: null,
    title: { en: "Aurore", tr: "Aurore" },
    subtitle: { en: "Diamond necklace", tr: "Pırlanta kolye" },
    description: { en: null, tr: null },
    placeholder: true,
    layout: { aspect: "landscape", span: 7, start: 1, offset: "sm" },
  },
  {
    id: "rubis",
    imageSlot: "ref.rubis",
    category: "bespoke",
    year: null,
    title: { en: "Rubis", tr: "Rubis" },
    subtitle: { en: "Ruby & diamond ring", tr: "Yakut ve pırlanta yüzük" },
    description: { en: null, tr: null },
    placeholder: true,
    featured: true,
    layout: { aspect: "portrait", span: 4, start: 9, offset: "none" },
  },
  {
    id: "saphir",
    imageSlot: "ref.saphir",
    category: "private",
    year: null,
    title: { en: "Saphir", tr: "Saphir" },
    subtitle: { en: "Sapphire ring", tr: "Safir yüzük" },
    description: { en: null, tr: null },
    placeholder: true,
    layout: { aspect: "portrait", span: 4, start: 2, offset: "md" },
  },
  {
    id: "rosee",
    imageSlot: "ref.rosee",
    category: "signature",
    year: null,
    title: { en: "Rosée", tr: "Rosée" },
    subtitle: { en: "Diamond drop earrings", tr: "Pırlanta sarkıt küpe" },
    description: { en: null, tr: null },
    placeholder: true,
    layout: { aspect: "tall", span: 4, start: 7, offset: "none" },
  },
  {
    id: "pave",
    imageSlot: "ref.pave",
    category: "bespoke",
    year: null,
    title: { en: "Pavé", tr: "Pavé" },
    subtitle: { en: "Setting detail", tr: "Mıhlama detayı" },
    description: { en: null, tr: null },
    placeholder: true,
    layout: { aspect: "landscape", span: 6, start: 1, offset: "none" },
  },
  {
    id: "emeraude",
    imageSlot: "ref.emeraude",
    category: "private",
    year: null,
    title: { en: "Émeraude", tr: "Émeraude" },
    subtitle: { en: "Emerald & diamond pendant", tr: "Zümrüt ve pırlanta kolye ucu" },
    description: { en: null, tr: null },
    placeholder: true,
    layout: { aspect: "square", span: 5, start: 8, offset: "md" },
  },
];
