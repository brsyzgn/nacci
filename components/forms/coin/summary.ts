import type { Dictionary } from "@/content/en";
import { COIN_BOX_FEE_TRY, COIN_SPECS, formatTry, type CoinFormState } from "@/lib/bespoke/coin";
import { COIN_PRICING, formatCount, formatMoney, formatTotals, quoteCoin, unitProductPriceFor } from "@/lib/bespoke/coin-pricing";

export type CoinCopy = Dictionary["request"]["coin"];

export interface CoinSummaryData {
  size: string | null;
  thickness: string | null;
  metal: string | null;
  weight: string | null;
  weightTotal: string | null;
  finishes: string[];
  accessories: string[];
  box: string | null;
  boxFee: string | null;
  quantity: string | null;
  /** Price of one coin — known as soon as the diameter is chosen. */
  unitProduct: string | null;
  /** The die fee's share per coin — needs a valid quantity. */
  unitMold: string | null;
  /** One-off die fee ("4.000 €"), shown only as a quiet note. */
  totalMold: string | null;
  totalProduct: string | null;
  /** Product + die fee, one figure per currency ("3.750.000 TL + 4.000 €"). */
  orderTotal: string | null;
}

/** Everything the summary panel, the live bar and the stage headings display — derived, never stored. */
export function buildCoinSummary(c: CoinFormState, copy: CoinCopy, locale: string): CoinSummaryData {
  const spec = c.size ? COIN_SPECS[c.size] : null;
  const weight = spec && c.metal ? spec.weightG[c.metal] : null;
  const gr = copy.units.gram;
  // The diameter alone fixes the unit product price and the die fee; the per-piece die fee and the
  // totals appear once there is a valid quantity.
  const pricing = c.size ? COIN_PRICING[c.size] : null;
  const quote = c.size ? quoteCoin(c.size, c.metal || null, c.quantity) : null;
  return {
    size: c.size ? copy.sizes[c.size] : null,
    thickness: spec ? `${spec.thicknessMm} ${copy.units.mm}` : null,
    metal: c.metal ? copy.metals[c.metal].name : null,
    weight: weight !== null ? `${formatCount(weight, locale)} ${gr}` : null,
    weightTotal:
      weight !== null && c.quantity
        ? copy.summary.totalWeight.replace("{n}", formatCount(weight * c.quantity, locale))
        : null,
    finishes: c.finishes.map((id) => copy.finishes.items[id]),
    accessories: c.accessories.map((id) => {
      const detail = id === "two-tone" ? copy.accessories.details["two-tone"] : "";
      return detail ? `${copy.accessories.items[id]} (${detail})` : copy.accessories.items[id];
    }),
    box: c.box ? copy.box.items[c.box].name : null,
    boxFee: c.box ? `+${formatTry(COIN_BOX_FEE_TRY[c.box], locale)}` : null,
    quantity: c.quantity ? `${formatCount(c.quantity, locale)} ${copy.units.piece}` : null,
    unitProduct: pricing
      ? formatMoney(quote?.unitProductPrice ?? unitProductPriceFor(pricing, 1, c.metal || null), locale)
      : null,
    unitMold: quote ? formatMoney(quote.unitMoldPrice, locale) : null,
    totalMold: pricing ? formatMoney(pricing.totalMoldPrice, locale) : null,
    totalProduct: quote ? formatMoney(quote.totalProductPrice, locale) : null,
    orderTotal: quote ? formatTotals(quote.orderTotals, locale) : null,
  };
}
