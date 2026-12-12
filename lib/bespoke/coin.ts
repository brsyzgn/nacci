/**
 * Commemorative-coin ("Hatıra Para") configuration — ids and the figures the
 * maison supplied. Labels live in the dictionary (`request.coin`); this module
 * is imported by the browser (live summary) AND the server (validation, notes).
 *
 * Pricing rule: only figures that were actually provided exist. The die fee and the
 * unit product price live in `coin-pricing.ts` (with all the arithmetic); the box
 * surcharge and metal weights are here. Surface-treatment and accessory prices are
 * NOT in the project, so they are never calculated — the order is a quote request for those.
 */
import { COIN_QUANTITY_MAX, COIN_QUANTITY_MIN, COIN_QUANTITY_PRESETS, formatCount, formatMoney, money, quoteCoin, type CoinQuote } from "./coin-pricing";

export { COIN_QUANTITY_MAX, COIN_QUANTITY_MIN, COIN_QUANTITY_PRESETS, formatCount };

export const COIN_SIZES = ["3cm", "4cm", "7cm"] as const;
export const COIN_METALS = ["silver", "brass"] as const;
export const COIN_FINISHES = ["gold-plating", "nickel-chrome", "silver-oxide", "enamel"] as const;
export const COIN_ACCESSORIES = ["necklace-loop", "pin-back", "two-tone"] as const;
export const COIN_BOXES = ["mahogany", "mdf"] as const;

export type CoinSize = (typeof COIN_SIZES)[number];
export type CoinMetal = (typeof COIN_METALS)[number];
export type CoinFinish = (typeof COIN_FINISHES)[number];
export type CoinAccessory = (typeof COIN_ACCESSORIES)[number];
export type CoinBox = (typeof COIN_BOXES)[number];

export interface CoinSpec {
  /** Millimetres. */
  diameterMm: number;
  thicknessMm: number;
  /** Grams per piece. */
  weightG: Record<CoinMetal, number>;
}

export const COIN_SPECS: Record<CoinSize, CoinSpec> = {
  "3cm": { diameterMm: 30, thicknessMm: 3, weightG: { silver: 20, brass: 18 } },
  "4cm": { diameterMm: 40, thicknessMm: 3, weightG: { silver: 40, brass: 32 } },
  "7cm": { diameterMm: 70, thicknessMm: 4, weightG: { silver: 150, brass: 130 } },
};

/** Optional box surcharge, TRY, exactly as supplied ("+800 TL" / "+1.000 TL"). */
export const COIN_BOX_FEE_TRY: Record<CoinBox, number> = { mahogany: 800, mdf: 1000 };

/** A complete, validated selection (what the server receives and stores). */
export interface CoinSelection {
  size: CoinSize;
  metal: CoinMetal;
  finishes: CoinFinish[];
  accessories: CoinAccessory[];
  box?: CoinBox;
  quantity: number;
}

/** What the server stores and sends: the selection plus the figures calculated for it (see `coin-pricing.ts`). */
export type CoinOrder = CoinSelection & { pricing: CoinQuote };

/** The form's local state — empty strings / null while the customer is still choosing. */
export interface CoinFormState {
  size: CoinSize | "";
  metal: CoinMetal | "";
  finishes: CoinFinish[];
  accessories: CoinAccessory[];
  box: CoinBox | "";
  quantity: number | null;
}

export const emptyCoin: CoinFormState = {
  size: "",
  metal: "",
  finishes: [],
  accessories: [],
  box: "",
  quantity: null,
};

/** Form state → wire payload (empty choices become `undefined` so zod reports them). */
export function coinPayload(c: CoinFormState) {
  return {
    size: c.size || undefined,
    metal: c.metal || undefined,
    finishes: c.finishes,
    accessories: c.accessories,
    box: c.box || undefined,
    quantity: c.quantity ?? undefined,
  };
}

/** Toggle an id in a list, keeping the canonical (catalogue) order. */
export function toggleInOrder<T extends string>(order: readonly T[], list: readonly T[], id: T): T[] {
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  return order.filter((x) => next.includes(x));
}

/** "3.750 TL" */
export function formatTry(n: number, locale: string): string {
  return formatMoney(money(n, "TRY"), locale);
}

/** Plain-English lines for the maison's notification / record (no UI strings involved). */
export function coinSummaryLines(c: CoinSelection | CoinOrder): string[] {
  const spec = COIN_SPECS[c.size];
  // A stored order carries the figures it was sent with; a bare selection is priced here.
  const q = "pricing" in c ? c.pricing : quoteCoin(c.size, c.metal, c.quantity);
  const m = (x: Parameters<typeof formatMoney>[0]) => formatMoney(x, "en");
  return [
    `Commemorative coin: ${c.size} (diameter ${spec.diameterMm / 10} cm, thickness ${spec.thicknessMm} mm)`,
    `Metal: ${c.metal} (${spec.weightG[c.metal]} g per piece)`,
    `Quantity: ${formatCount(c.quantity, "en")} (total metal ≈ ${formatCount(spec.weightG[c.metal] * c.quantity, "en")} g)`,
    ...(q
      ? [
          `Unit product price: ${m(q.unitProductPrice)}`,
          `Unit die fee: ${m(q.unitMoldPrice)} (total die fee ${m(q.totalMoldPrice)} ÷ ${formatCount(q.selectedQuantity, "en")})`,
          `Total die fee (one-time): ${m(q.totalMoldPrice)}`,
          `Total product price: ${m(q.totalProductPrice)} (${m(q.unitProductPrice)} × ${formatCount(q.selectedQuantity, "en")})`,
          `Order total before options (currencies not converted): ${q.orderTotals.map(m).join(" + ")}`,
        ]
      : []),
    `Surface treatments: ${c.finishes.length ? c.finishes.join(", ") : "none"}`,
    `Accessories: ${c.accessories.length ? c.accessories.join(", ") : "none"}`,
    `Box: ${c.box ? `${c.box} (+${formatTry(COIN_BOX_FEE_TRY[c.box], "en")})` : "none"}`,
    "Surface-treatment, accessory and box prices: to be quoted / confirmed",
  ];
}
