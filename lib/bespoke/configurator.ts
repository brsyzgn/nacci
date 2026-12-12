import type { Metal, Stone } from "@/types/bespoke";

/**
 * MATERIAL & GEMSTONE CONFIGURATION — one source of truth
 * -----------------------------------------------------------------------------
 * Imported by the browser (to render the configurator) AND by the route handler
 * (to validate what arrives). It holds ids only — no copy. Every label lives in
 * the dictionary (`request.preferences`) so both languages stay in sync.
 *
 * CAPABILITY ≠ AVAILABILITY
 *   This file says what the UI is able to ask. It does NOT say what Diamond&Luxury
 *   stocks or guarantees. Every value is stored as a customer PREFERENCE.
 *   Options flagged `pending: true` are values the business has not yet confirmed
 *   (see `PENDING_BUSINESS_VALUES`); flip the flag — or delete the option — once
 *   the maison decides. Nothing else in the code needs to change.
 *
 * ADDING A MATERIAL OR STONE
 *   Add an entry below + its labels in `content/{en,tr}.ts` (the compiler will
 *   point at what is missing). The components never branch on a specific id.
 */

export interface OptionDef {
  /** Stored value. Language-neutral and stable. */
  id: string;
  /** Dictionary key for the label, when it differs from `id` (e.g. "round" → "round-brilliant"). */
  labelId?: string;
  /** Not yet confirmed by the business — shown as a preference only. */
  pending?: boolean;
  /** A maison-signature option, drawn with extra emphasis. */
  signature?: boolean;
}

export type FieldKind = "text" | "ruler" | "cut";

export interface FieldDef {
  /** Stable key — also the dictionary key for the field's label. */
  id: string;
  kind: FieldKind;
  options: readonly OptionDef[];
  /** Append a "Kararsızım" option. Default true. */
  undecided?: boolean;
}

export interface MaterialDef {
  id: Metal;
  family: "gold" | "platinum" | "silver";
  fields: readonly FieldDef[];
}

export interface GemstoneDef {
  id: Exclude<Stone, "other">;
  /** Homepage master that represents this stone (`/images/gems/<asset>-master.webp`). */
  asset: string;
  fields: readonly FieldDef[];
}

export const UNDECIDED = "undecided";

const o = (id: string, extra: Partial<OptionDef> = {}): OptionDef => ({ id, ...extra });

/* --------------------------------- metals --------------------------------- */

const goldPurity: FieldDef = {
  id: "goldPurity",
  kind: "ruler",
  // Requested by the maison for this configurator.
  options: [o("14k"), o("18k"), o("21k")],
  undecided: true,
};

const platinumPurity: FieldDef = {
  id: "platinumPurity",
  kind: "ruler",
  // NEEDS BUSINESS CONFIRMATION — Pt950 is the common fineness, not a statement of what is stocked.
  options: [o("pt950", { pending: true })],
  undecided: true,
};

const silverFineness: FieldDef = {
  id: "silverFineness",
  kind: "ruler",
  // NEEDS BUSINESS CONFIRMATION — 925 is the common fineness, not a statement of what is stocked.
  options: [o("925", { pending: true })],
  undecided: true,
};

export const MATERIALS: readonly MaterialDef[] = [
  { id: "yellow-gold", family: "gold", fields: [goldPurity] },
  { id: "white-gold", family: "gold", fields: [goldPurity] },
  { id: "rose-gold", family: "gold", fields: [goldPurity] },
  { id: "platinum", family: "platinum", fields: [platinumPurity] },
  { id: "silver", family: "silver", fields: [silverFineness] },
];

/* -------------------------------- gemstones -------------------------------- */

const carat: FieldDef = {
  id: "carat",
  kind: "ruler",
  // Preference ranges, not inventory.
  options: [o("0.30"), o("0.50"), o("0.70"), o("1.00"), o("1.50"), o("2.00"), o("2.00-plus", { labelId: "2-plus" })],
};

const sizeRanges = [o("under-1"), o("1-2"), o("2-3"), o("3-plus")] as const;

const cutFor = (ids: readonly string[], overrides: Record<string, Partial<OptionDef>> = {}): FieldDef => ({
  id: "cut",
  kind: "cut",
  options: ids.map((id) => o(id, overrides[id])),
  undecided: !ids.includes("other"),
});

const diamondCut: FieldDef = {
  id: "cut",
  kind: "cut",
  options: [
    o("round", { labelId: "round-brilliant" }),
    o("oval"),
    o("emerald"),
    o("cushion"),
    o("pear"),
    o("marquise"),
    o("princess"),
    o("radiant"),
    // The maison's signature cut. Listed because the site presents it (Leonardo Da Vinci Cut page); NEEDS BUSINESS
    // CONFIRMATION that it can be requested as a preference here.
    o("leonardo", { signature: true, pending: true }),
  ],
  undecided: true,
};

export const GEMSTONES: readonly GemstoneDef[] = [
  {
    id: "diamond",
    asset: "round-brilliant",
    fields: [
      diamondCut,
      carat,
      { id: "diamondColor", kind: "text", options: [o("d-f"), o("g-h"), o("i-j")] },
      { id: "clarity", kind: "text", options: [o("fl-if"), o("vvs"), o("vs"), o("si")] },
    ],
  },
  {
    id: "colored-diamond",
    asset: "pink-diamond",
    fields: [
      { id: "fancyColor", kind: "text", options: [o("yellow"), o("pink"), o("blue"), o("other")], undecided: true },
      cutFor(["round", "oval", "emerald", "cushion", "pear", "radiant"], { round: { labelId: "round-brilliant" } }),
      { id: "caratRange", kind: "ruler", options: sizeRanges },
    ],
  },
  {
    id: "emerald",
    asset: "emerald",
    fields: [
      cutFor(["emerald", "oval", "cushion", "pear", "other"]),
      { id: "size", kind: "ruler", options: sizeRanges },
      { id: "emeraldColor", kind: "text", options: [o("light"), o("medium"), o("intense")] },
    ],
  },
  {
    id: "ruby",
    asset: "ruby",
    fields: [
      cutFor(["oval", "cushion", "round", "pear", "emerald", "other"]),
      { id: "size", kind: "ruler", options: sizeRanges },
      { id: "rubyColor", kind: "text", options: [o("classic-red"), o("deep-red")] },
    ],
  },
  {
    id: "sapphire",
    asset: "sapphire",
    fields: [
      { id: "sapphireColor", kind: "text", options: [o("royal-blue"), o("deep-blue"), o("light-blue"), o("other")] },
      cutFor(["oval", "cushion", "emerald", "round", "pear"]),
      { id: "size", kind: "ruler", options: sizeRanges },
    ],
  },
];

/* --------------------------------- helpers --------------------------------- */

const materialById = new Map(MATERIALS.map((m) => [m.id as string, m]));
const gemstoneById = new Map(GEMSTONES.map((g) => [g.id as string, g]));

export const getMaterial = (id: string) => materialById.get(id);
export const getGemstone = (id: string) => gemstoneById.get(id);

/** Option ids a field accepts (including "undecided" when it is offered). */
export function fieldOptionIds(field: FieldDef): string[] {
  const ids = field.options.map((opt) => opt.id);
  if (field.undecided !== false) ids.push(UNDECIDED);
  return ids;
}

export function fieldsFor(kind: "metal" | "stone", id: string): readonly FieldDef[] {
  return (kind === "metal" ? getMaterial(id)?.fields : getGemstone(id)?.fields) ?? [];
}

/**
 * Keep only the selections that are still valid for `id`'s fields. Used when the
 * customer switches material or stone, so a shared answer (e.g. cut: oval)
 * survives the change while an invalid one is dropped.
 */
export function pruneOptions(
  kind: "metal" | "stone",
  id: string,
  selected: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const field of fieldsFor(kind, id)) {
    const value = selected[field.id];
    if (value && fieldOptionIds(field).includes(value)) out[field.id] = value;
  }
  return out;
}

/** Server-side check: every key must be a field of `id`, every value one of its options. */
export function optionsAreValid(kind: "metal" | "stone", id: string | undefined, selected: Record<string, string>): boolean {
  const entries = Object.entries(selected);
  if (!entries.length) return true;
  if (!id) return false;
  const fields = new Map(fieldsFor(kind, id).map((f) => [f.id, f]));
  return entries.every(([key, value]) => {
    const field = fields.get(key);
    return !!field && fieldOptionIds(field).includes(value);
  });
}

/**
 * Progressive disclosure: how many fields to show. Everything up to the last
 * answered field stays open (so any answer can be changed), plus the next
 * unanswered one. "Undecided" counts as an answer.
 */
export function visibleCount(fields: readonly FieldDef[], selected: Record<string, string>): number {
  let last = -1;
  fields.forEach((f, i) => {
    if (selected[f.id]) last = i;
  });
  return Math.min(fields.length, last + 2);
}

/**
 * Values that still need the maison's confirmation before they may be presented as
 * something other than a preference. Surfaced in docs and the delivery report.
 */
export const PENDING_BUSINESS_VALUES: readonly { scope: string; field: string; option: string }[] = [
  ...MATERIALS.flatMap((m) => m.fields.flatMap((f) => f.options.filter((x) => x.pending).map((x) => ({ scope: m.id, field: f.id, option: x.id })))),
  ...GEMSTONES.flatMap((g) => g.fields.flatMap((f) => f.options.filter((x) => x.pending).map((x) => ({ scope: g.id, field: f.id, option: x.id })))),
];
