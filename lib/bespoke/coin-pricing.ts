/**
 * Commemorative-coin pricing — the single place where prices are stored and calculated.
 *
 * The configurator, the order summary, the server's request record and the notification e-mail all
 * read from here, so what the customer sees is exactly what is sent.
 *
 * Rules
 *  - Only figures the maison supplied are stored (total die fee and unit product price per diameter).
 *    Nothing is estimated, discounted or converted.
 *  - Money is an integer count of minor units (cent / kuruş) with its own currency. Currencies are never
 *    added to one another — a total is a list with one figure per currency.
 *  - The die (kalıp) is a one-off cost for a design and size. The customer sees it per piece:
 *      unit die fee   = total die fee / quantity
 *      total product  = unit product price × quantity
 *    The die fee is never multiplied by the quantity again.
 *  - The per-piece die fee is kept un-rounded; rounding happens only when it is displayed (`formatMoney`).
 *
 * This file imports types only, so it can also be run directly by Node for the tests in `scripts/`.
 */
import type { CoinMetal, CoinSize } from "./coin";

export type Currency = "TRY" | "EUR" | "USD";

/** An amount in minor units (1/100). Catalogue values are whole numbers; per-piece results may be fractional. */
export interface Money {
  amountMinor: number;
  currency: Currency;
}

/** A future quantity-based production price (e.g. "from 1.000 pieces, 3.400 TL each"). */
export interface QuantityPricingTier {
  /** The tier applies from this quantity on (inclusive). */
  minQuantity: number;
  unitProductPrice: Money;
  /** Limit the tier to some metals; omitted = every metal. */
  materials?: readonly CoinMetal[];
}

export interface CoinPricing {
  /** One-off die (kalıp) fee for the design at this diameter. */
  totalMoldPrice: Money;
  /** Price of one coin. */
  unitProductPrice: Money;
  /**
   * Quantity-based production prices. Empty on purpose: no volume price has been supplied, so none is applied.
   * Add tiers here when the maison provides them — nothing else needs to change.
   */
  quantityPricingTiers: readonly QuantityPricingTier[];
}

/** `amount` in whole currency units (e.g. 3750) → minor units. */
export const money = (amount: number, currency: Currency): Money => ({
  amountMinor: Math.round(amount * 100),
  currency,
});

/**
 * As supplied by the maison, per diameter:
 *   total die fee       3 cm 3.500 €   4 cm 4.000 €   7 cm 4.500 €
 *   unit product price  3 cm 3.000 TL  4 cm 3.750 TL  7 cm 6.000 TL
 * (An earlier build had these two columns swapped.)
 */
export const COIN_PRICING: Record<CoinSize, CoinPricing> = {
  "3cm": { totalMoldPrice: money(3500, "EUR"), unitProductPrice: money(3000, "TRY"), quantityPricingTiers: [] },
  "4cm": { totalMoldPrice: money(4000, "EUR"), unitProductPrice: money(3750, "TRY"), quantityPricingTiers: [] },
  "7cm": { totalMoldPrice: money(4500, "EUR"), unitProductPrice: money(6000, "TRY"), quantityPricingTiers: [] },
};

/** Order quantity limits and the quick choices offered in the configurator. */
export const COIN_QUANTITY_PRESETS = [10, 50, 100, 250, 500, 1000, 5000, 10000] as const;
export const COIN_QUANTITY_MIN = 1;
export const COIN_QUANTITY_MAX = 100_000;

/** A usable order quantity: a whole number within limits (so 0, negatives, decimals, NaN and Infinity are refused). */
export function isValidQuantity(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n >= COIN_QUANTITY_MIN && n <= COIN_QUANTITY_MAX;
}

/** The unit product price for a quantity: the highest matching tier, otherwise the base price. */
export function unitProductPriceFor(pricing: CoinPricing, quantity: number, material: CoinMetal | null): Money {
  let best: QuantityPricingTier | null = null;
  for (const tier of pricing.quantityPricingTiers) {
    if (quantity < tier.minQuantity) continue;
    if (tier.materials && (!material || !tier.materials.includes(material))) continue;
    if (!best || tier.minQuantity > best.minQuantity) best = tier;
  }
  return best ? best.unitProductPrice : pricing.unitProductPrice;
}

/** Unit die fee = total die fee / quantity. Not rounded. */
export function unitMoldPriceOf(total: Money, quantity: number): Money {
  return { amountMinor: total.amountMinor / quantity, currency: total.currency };
}

/** Adds amounts per currency. Different currencies stay separate lines — there is no conversion. */
export function sumByCurrency(items: readonly Money[]): Money[] {
  const out: Money[] = [];
  for (const m of items) {
    const found = out.find((x) => x.currency === m.currency);
    if (found) found.amountMinor += m.amountMinor;
    else out.push({ ...m });
  }
  return out;
}

export interface CoinQuote {
  size: CoinSize;
  /** `null` while the metal is not chosen yet (the figures do not depend on it until a metal-specific tier exists). */
  materialType: CoinMetal | null;
  selectedQuantity: number;
  /** Price of one coin. */
  unitProductPrice: Money;
  /** The die fee's share per coin (un-rounded). */
  unitMoldPrice: Money;
  /** One-off die fee. */
  totalMoldPrice: Money;
  /** unit product price × quantity. */
  totalProductPrice: Money;
  /** total product + total die fee, one figure per currency (never converted). */
  orderTotals: Money[];
}

/** The complete figures for a valid selection, or `null` while the quantity is missing or invalid. */
export function quoteCoin(size: CoinSize, material: CoinMetal | null, quantity: unknown): CoinQuote | null {
  if (!isValidQuantity(quantity)) return null;
  const pricing = COIN_PRICING[size];
  const unitProductPrice = unitProductPriceFor(pricing, quantity, material);
  const totalProductPrice: Money = { amountMinor: unitProductPrice.amountMinor * quantity, currency: unitProductPrice.currency };
  return {
    size,
    materialType: material,
    selectedQuantity: quantity,
    unitProductPrice,
    unitMoldPrice: unitMoldPriceOf(pricing.totalMoldPrice, quantity),
    totalMoldPrice: pricing.totalMoldPrice,
    totalProductPrice,
    orderTotals: sumByCurrency([totalProductPrice, pricing.totalMoldPrice]),
  };
}

/* --------------------------------- display --------------------------------- */

const SYMBOL: Record<Currency, string> = { TRY: "TL", EUR: "€", USD: "USD" };

const nf = new Map<string, Intl.NumberFormat>();
function numberFormat(locale: string, min: number, max: number): Intl.NumberFormat {
  const key = `${locale}|${min}|${max}`;
  let f = nf.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US", { minimumFractionDigits: min, maximumFractionDigits: max });
    nf.set(key, f);
  }
  return f;
}

/** Whole numbers with thousands separators ("1.000" / "1,000"). */
export function formatCount(n: number, locale: string): string {
  return numberFormat(locale, 0, 0).format(n);
}

/**
 * "4.000 €", "3.750 TL", "0,80 €" (Turkish) — whole amounts without decimals, otherwise two decimals.
 * A very small amount keeps enough decimals to stay visible ("0,035 €") rather than rounding to zero.
 * This is the only place amounts are rounded.
 */
export function formatMoney(m: Money, locale: string): string {
  const major = m.amountMinor / 100;
  const a = Math.abs(major);
  let digits = 2;
  if (a > 0 && a < 0.1) {
    digits = 3;
    while (digits < 8 && Math.round(a * 10 ** digits) < 10) digits++;
  }
  const whole = digits === 2 && Math.round(a * 100) % 100 === 0;
  const f = whole ? numberFormat(locale, 0, 0) : numberFormat(locale, 2, digits);
  return `${f.format(major)} ${SYMBOL[m.currency]}`;
}

/** The same figures as `formatMoney`, joined for a total in several currencies: "3.750.000 TL + 4.000 €". */
export function formatTotals(totals: readonly Money[], locale: string): string {
  return totals.map((t) => formatMoney(t, locale)).join(" + ");
}
