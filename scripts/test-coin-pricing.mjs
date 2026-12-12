// Run with:  npm test      (Node strips the TypeScript types — no build step)
import test from "node:test";
import assert from "node:assert/strict";
import {
  COIN_PRICING,
  COIN_QUANTITY_PRESETS,
  formatMoney,
  formatTotals,
  isValidQuantity,
  money,
  quoteCoin,
  sumByCurrency,
  unitMoldPriceOf,
  unitProductPriceFor,
} from "../lib/bespoke/coin-pricing.ts";

const tr = (m) => formatMoney(m, "tr");
const en = (m) => formatMoney(m, "en");

test("supplied figures are matched to the right fields (die fee is EUR, product is TRY)", () => {
  assert.deepEqual(COIN_PRICING["3cm"].totalMoldPrice, money(3500, "EUR"));
  assert.deepEqual(COIN_PRICING["3cm"].unitProductPrice, money(3000, "TRY"));
  assert.deepEqual(COIN_PRICING["4cm"].totalMoldPrice, money(4000, "EUR"));
  assert.deepEqual(COIN_PRICING["4cm"].unitProductPrice, money(3750, "TRY"));
  assert.deepEqual(COIN_PRICING["7cm"].totalMoldPrice, money(4500, "EUR"));
  assert.deepEqual(COIN_PRICING["7cm"].unitProductPrice, money(6000, "TRY"));
  for (const p of Object.values(COIN_PRICING)) {
    assert.equal(p.totalMoldPrice.currency, "EUR");
    assert.equal(p.unitProductPrice.currency, "TRY");
    assert.equal(p.quantityPricingTiers.length, 0, "no volume price may be invented");
  }
});

test("4.000 € die fee, per piece, for every quantity in the brief", () => {
  const expected = {
    1: "4.000 €", 10: "400 €", 25: "160 €", 50: "80 €", 100: "40 €", 250: "16 €",
    500: "8 €", 1000: "4 €", 2000: "2 €", 5000: "0,80 €", 10000: "0,40 €",
  };
  for (const [qty, text] of Object.entries(expected)) {
    const q = quoteCoin("4cm", "silver", Number(qty));
    assert.equal(tr(q.unitMoldPrice), text, `quantity ${qty}`);
    assert.equal(q.totalMoldPrice.amountMinor, 400000, "the total die fee never changes");
  }
});

test("every preset gives a finite, non-zero figure", () => {
  for (const size of ["3cm", "4cm", "7cm"]) {
    for (const n of COIN_QUANTITY_PRESETS) {
      const q = quoteCoin(size, "brass", n);
      assert.ok(q.unitMoldPrice.amountMinor > 0 && Number.isFinite(q.unitMoldPrice.amountMinor));
      assert.notEqual(tr(q.unitMoldPrice).replace(/[^\d]/g, "").replace(/0/g, ""), "");
    }
  }
});

test("tiny amounts never display as zero", () => {
  const q = quoteCoin("3cm", "silver", 100_000); // 3.500 € / 100.000 = 0,035 €
  assert.equal(tr(q.unitMoldPrice), "0,035 €");
  assert.equal(en(q.unitMoldPrice), "0.035 €");
  assert.equal(tr(unitMoldPriceOf(money(4000, "EUR"), 99_999)), "0,04 €");
});

test("the die fee is not multiplied by the quantity again", () => {
  const q = quoteCoin("4cm", "silver", 1000);
  assert.equal(q.unitMoldPrice.amountMinor * 1000, q.totalMoldPrice.amountMinor);
  assert.equal(q.totalProductPrice.amountMinor, 375000 * 1000);
  assert.equal(tr(q.totalProductPrice), "3.750.000 TL");
});

test("order total keeps currencies apart (no conversion)", () => {
  const q = quoteCoin("4cm", "silver", 1000);
  assert.equal(q.orderTotals.length, 2);
  assert.equal(formatTotals(q.orderTotals, "tr"), "3.750.000 TL + 4.000 €");
  const same = sumByCurrency([money(10, "EUR"), money(5, "EUR"), money(7, "TRY")]);
  assert.deepEqual(same, [money(15, "EUR"), money(7, "TRY")]);
});

test("changing the diameter changes the figures; changing the quantity does not touch the product price", () => {
  const a = quoteCoin("3cm", "silver", 500);
  const b = quoteCoin("7cm", "silver", 500);
  assert.equal(tr(a.unitProductPrice), "3.000 TL");
  assert.equal(tr(b.unitProductPrice), "6.000 TL");
  assert.equal(tr(a.unitMoldPrice), "7 €");
  assert.equal(tr(b.unitMoldPrice), "9 €");
  assert.equal(tr(quoteCoin("4cm", "silver", 10).unitProductPrice), tr(quoteCoin("4cm", "silver", 10000).unitProductPrice));
});

test("invalid quantities are refused", () => {
  for (const bad of [0, -1, -100, 1.5, 0.4, NaN, Infinity, "10", "", null, undefined, 100_001, 1e21]) {
    assert.equal(isValidQuantity(bad), false, String(bad));
    assert.equal(quoteCoin("4cm", "silver", bad), null, String(bad));
  }
  for (const ok of [1, 10, 10_000, 100_000]) assert.equal(isValidQuantity(ok), true);
});

test("quantity-based tiers apply only when defined, highest matching tier wins", () => {
  const base = COIN_PRICING["4cm"];
  assert.deepEqual(unitProductPriceFor(base, 10_000, "silver"), money(3750, "TRY"));
  const tiered = {
    ...base,
    quantityPricingTiers: [
      { minQuantity: 1000, unitProductPrice: money(3500, "TRY") },
      { minQuantity: 5000, unitProductPrice: money(3300, "TRY") },
      { minQuantity: 100, unitProductPrice: money(3600, "TRY"), materials: ["brass"] },
    ],
  };
  assert.deepEqual(unitProductPriceFor(tiered, 999, "silver"), money(3750, "TRY"));
  assert.deepEqual(unitProductPriceFor(tiered, 999, "brass"), money(3600, "TRY"));
  assert.deepEqual(unitProductPriceFor(tiered, 1000, "silver"), money(3500, "TRY"));
  assert.deepEqual(unitProductPriceFor(tiered, 6000, "silver"), money(3300, "TRY"));
});

test("Turkish and English number formats", () => {
  assert.equal(tr(money(3750, "TRY")), "3.750 TL");
  assert.equal(en(money(3750, "TRY")), "3,750 TL");
  assert.equal(tr(money(1333.33, "EUR")), "1.333,33 €");
  assert.equal(tr(money(0.8, "EUR")), "0,80 €");
});
