import type { Locale } from "@/lib/i18n";

export type ReferenceCategory = "bespoke" | "private" | "signature" | "collaboration";

/**
 * A reference piece. Designed to map 1:1 to a future CMS/DB record.
 * Never add a real client name without documented consent.
 */
export interface ReferenceItem {
  id: string;
  /** Matches an entry in data/images.ts */
  imageSlot: string;
  category: ReferenceCategory;
  /** `null` = not yet confirmed (the UI shows an honest placeholder). */
  year: number | null;
  /** Editorial name, e.g. "Celeste". */
  title: Record<Locale, string>;
  /** Plain descriptor under the name, e.g. "Oval-cut diamond ring". No specs. */
  subtitle: Record<Locale, string>;
  description: Record<Locale, string | null>;
  /** Shown on the home teaser (use exactly 3: tall, square, portrait). */
  featured?: boolean;
  /** True while the entry is stand-in content. */
  placeholder: boolean;
  /**
   * Optional case-study copy for the reference detail page. Every field is
   * `null` until written from an approved commission — never invent a story.
   */
  story?: ReferenceStory;
  /**
   * Per-chapter photography for the detail page: story section id → slot id
   * in data/images.ts. Placeholder entries fall back to illustrative visuals.
   */
  storyImages?: Partial<Record<keyof Omit<ReferenceStory, "materials" | "stone">, string>>;
  /** Controlled asymmetry on the gallery grid (12 columns, lg+). */
  layout: {
    aspect: "portrait" | "landscape" | "square" | "tall";
    span: 3 | 4 | 5 | 6 | 7;
    start: number; // 1..12 grid column start
    offset: "none" | "sm" | "md" | "lg"; // vertical stagger
  };
}

/** Section ids match `dictionary.references.detail.sections[].id`. */
export interface ReferenceStory {
  /** Plain-language material list, e.g. "18k white gold". Verified only. */
  materials: Record<Locale, string> | null;
  stone: Record<Locale, string> | null;
  inspiration: Record<Locale, string> | null;
  design: Record<Locale, string> | null;
  material: Record<Locale, string> | null;
  craft: Record<Locale, string> | null;
  final: Record<Locale, string> | null;
}

export interface LeonardoSectionContent {
  id: string;
  /** Verified, client-supplied text. `null` until supplied. */
  body: Record<Locale, string> | null;
  /** Verified, client-supplied facts (e.g. "Facets" → "..."). */
  facts: { label: Record<Locale, string>; value: string }[];
  verified: boolean;
}