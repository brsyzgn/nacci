"use client";

import { useCallback, useId, useMemo, useState } from "react";
import clsx from "clsx";
import { m } from "framer-motion";
import type { Dictionary } from "@/content/en";
import type { Locale } from "@/lib/i18n";
import {
  COIN_ACCESSORIES,
  COIN_BOXES,
  COIN_BOX_FEE_TRY,
  COIN_FINISHES,
  COIN_METALS,
  COIN_SIZES,
  COIN_SPECS,
  formatTry,
  toggleInOrder,
  type CoinAccessory,
  type CoinFinish,
  type CoinFormState,
} from "@/lib/bespoke/coin";
import { COIN_QUANTITY_MAX, COIN_QUANTITY_PRESETS, formatCount } from "@/lib/bespoke/coin-pricing";
import { Disclose } from "../configurator/Disclose";
import { ObjectRow, type ObjectItem } from "../configurator/ObjectRow";
import { StageTitle } from "../configurator/StageTitle";
import { fill } from "../configurator/labels";
import type { CoinTile } from "../configurator/stage/coin-engine";
import type { StageConfig } from "../configurator/stage/useTileStage";
import { CoinSummary, type CoinStage } from "./CoinSummary";
import { buildCoinSummary } from "./summary";
import { ACCESSORY_TILES, BOX_TILES, FINISH_TILES, METAL_TILES, SIZE_TILES, coinPoster } from "./visuals";

export interface CoinError {
  /** Validation code: `coinSize` | `coinMetal` | `coinQuantity`. */
  code: string;
  text: string;
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * STEP 04 for the commemorative coin — Ölçü (with the order quantity) → Metal →
 * Yüzey / Aksesuar → Kutu, built from the same pieces as the ring and earring configurator:
 * a row of real objects turning in the studio (one WebGL stage per row), the
 * quiet text-tab fields, progressive disclosure and the "Değiştir" summary.
 * Only the objects are new — coins and boxes instead of bands and stones.
 *
 * Every figure comes from `lib/bespoke/coin-pricing.ts` (only what the atelier
 * supplied): the die fee is shared across the quantity, the unit product price
 * is the diameter's own. Surface treatments and accessories are still quoted.
 */
export function CoinConfigurator({
  dict,
  locale,
  coin,
  update,
  error,
}: {
  dict: Dictionary;
  locale: Locale;
  coin: CoinFormState;
  update: (patch: Partial<CoinFormState>) => void;
  error?: CoinError;
}) {
  const copy = dict.request.coin;
  const prefs = dict.request.preferences;
  const ids = {
    size: useId(),
    metal: useId(),
    finish: useId(),
    box: useId(),
    quantity: useId(),
  };
  const [draft, setDraft] = useState("");

  const s = buildCoinSummary(coin, copy, locale);
  const hasSize = !!coin.size;
  const hasMetal = !!coin.metal;
  const errorFor = (code: string) => (error?.code === code ? error.text : undefined);

  // Whole pieces only: digits are kept, a minus sign or leading zeros are dropped, and a decimal separator is refused outright.
  const decimalMark = locale === "tr" ? "," : ".";
  const setQuantity = (raw: string) => {
    if (raw.includes(decimalMark)) return;
    const digits = raw.replace(/\D/g, "").replace(/^0+/, "").slice(0, 6);
    const n = digits ? Math.min(Number(digits), COIN_QUANTITY_MAX) : null;
    setDraft(n ? String(n) : "");
    update({ quantity: n });
  };

  const edit = (stage: CoinStage) => {
    const el = document.getElementById(`${ids[stage]}-stage`);
    el?.scrollIntoView({
      behavior: calm() ? "auto" : "smooth",
      block: "start",
    });
    const target = el?.querySelector<HTMLElement>('button[aria-pressed="true"], input');
    (target ?? el?.querySelector<HTMLElement>("button"))?.focus({
      preventScroll: true,
    });
  };

  const spec = coin.size ? COIN_SPECS[coin.size] : null;
  const weight = spec && coin.metal ? spec.weightG[coin.metal] : null;

  return (
    <div>
      {/* ------------------------------- 01 · ÖLÇÜ ------------------------------- */}
      <section id={`${ids.size}-stage`} aria-labelledby={ids.size} className="scroll-mt-28">
        <StageTitle id={ids.size} index="01" title={copy.stages.size.title} value={s.size ?? ""} hint={copy.stages.size.hint} />
        <CoinRow
          prefix="size"
          ids={COIN_SIZES}
          tiles={SIZE_TILES}
          label={(id) => copy.sizes[id]}
          prefs={prefs}
          value={coin.size}
          onSelect={(id) => update({ size: coin.size === id ? "" : id })}
          labelledBy={ids.size}
        />
        <Disclose open={hasSize}>
          {spec ? (
            <div className="pt-6 md:pt-8">
              <div id={`${ids.quantity}-stage`} role="group" aria-labelledby={ids.quantity} className="scroll-mt-28 pb-8 md:pb-10">
                <p id={ids.quantity} className="label-caps mb-3 text-mute">
                  {copy.quantity.label}
                </p>
                <div className="flex flex-wrap gap-x-1 gap-y-2">
                  {COIN_QUANTITY_PRESETS.map((n) => {
                    const active = coin.quantity === n && draft === "";
                    return (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setDraft("");
                          update({ quantity: active ? null : n });
                        }}
                        className={clsx(
                          "group/opt relative inline-flex min-h-11 min-w-[3.6rem] flex-col items-start px-3 pb-1 pt-3 outline-none transition-colors duration-500 ease-luxe",
                          "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-champagne-deep",
                          active ? "text-ink" : "text-ink/55 hover:text-ink",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={clsx(
                            "absolute left-3 top-0 w-px origin-top bg-current transition-[height,background-color] duration-500 ease-luxe",
                            active ? "h-3 bg-champagne-deep" : "h-1.5 opacity-40 group-hover/opt:h-2.5",
                          )}
                        />
                        <span className="font-serif text-[1.55rem] font-light leading-none tabular-nums lining-nums md:text-[1.8rem]">
                          {formatCount(n, locale)}
                        </span>
                        <span
                          aria-hidden="true"
                          className={clsx(
                            "absolute bottom-0 left-3 right-3 h-px origin-left bg-champagne-deep transition-transform duration-500 ease-luxe",
                            active ? "scale-x-100" : "scale-x-0",
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
                <div className="mt-6 max-w-[17rem]">
                  <label htmlFor={`${ids.quantity}-custom`} className="label-caps mb-1 block text-mute">
                    {copy.quantity.custom}
                  </label>
                  <div className="flex items-baseline gap-4">
                    <input
                      id={`${ids.quantity}-custom`}
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={draft ? formatCount(Number(draft), locale) : ""}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder={copy.quantity.placeholder}
                      aria-invalid={errorFor("coinQuantity") ? true : undefined}
                      className="field-input font-serif text-[1.6rem] tabular-nums lining-nums"
                    />
                    <span className="label-caps text-mute">{copy.quantity.unit}</span>
                  </div>
                </div>
                <ErrorText>{errorFor("coinQuantity")}</ErrorText>
              </div>

              <Facts
                items={[
                  [copy.specs.diameter, `${spec.diameterMm / 10} ${copy.units.cm}`],
                  [copy.specs.thickness, `${spec.thicknessMm} ${copy.units.mm}`],
                  [copy.specs.silver, `${formatCount(spec.weightG.silver, locale)} ${copy.units.gram}`],
                  [copy.specs.brass, `${formatCount(spec.weightG.brass, locale)} ${copy.units.gram}`],
                  [copy.specs.die, s.unitMold ?? "—", true, true],
                  [copy.specs.original, s.unitProduct ?? "—", false, true],
                ]}
              />
              <p className="mt-5 max-w-xl text-[0.82rem] font-light leading-relaxed text-mute">{copy.quantity.pricingNote}</p>
              <p className="mt-2 max-w-xl text-[0.82rem] font-light leading-relaxed text-mute">{copy.preview}</p>
            </div>
          ) : null}
        </Disclose>
        <ErrorText>{errorFor("coinSize")}</ErrorText>
      </section>

      {/* ------------------------------- 02 · METAL ------------------------------ */}
      <Disclose open={hasSize}>
        <div className="pt-16 md:pt-24">
          <section id={`${ids.metal}-stage`} aria-labelledby={ids.metal} className="scroll-mt-28">
            <StageTitle id={ids.metal} index="02" title={copy.stages.metal.title} value={s.metal ?? ""} hint={copy.stages.metal.hint} />
            <Lazy open={hasSize}>
              <CoinRow
                prefix="metal"
                ids={COIN_METALS}
                tiles={METAL_TILES}
                label={(id) => copy.metals[id].name}
                prefs={prefs}
                value={coin.metal}
                onSelect={(id) => update({ metal: coin.metal === id ? "" : id })}
                labelledBy={ids.metal}
              />
            </Lazy>
            <Disclose open={hasMetal}>
              {coin.metal ? (
                <div className="pt-6 md:pt-8">
                  <p className="mb-5 font-serif text-[1.15rem] font-light italic text-charcoal">{copy.metals[coin.metal].note}</p>
                  {weight !== null ? (
                    <Facts
                      items={[
                        [`${copy.summary.rows.weight} · ${copy.summary.perPiece}`, `${formatCount(weight, locale)} ${copy.units.gram}`],
                      ]}
                    />
                  ) : null}
                </div>
              ) : null}
            </Disclose>
            <ErrorText>{errorFor("coinMetal")}</ErrorText>
          </section>
        </div>
      </Disclose>

      {/* ----------------------- 03 · YÜZEY İŞLEMİ & AKSESUAR ---------------------- */}
      <Disclose open={hasMetal}>
        <div className="pt-16 md:pt-24">
          <section id={`${ids.finish}-stage`} aria-labelledby={ids.finish} className="scroll-mt-28">
            <StageTitle id={ids.finish} index="03" title={copy.stages.finish.title} hint={copy.stages.finish.hint} />
            <Lazy open={hasMetal}>
              <div className="space-y-10 md:space-y-12">
                <div>
                  <FieldLabel>{copy.finishes.label}</FieldLabel>
                  <CoinRow
                    prefix="finish"
                    ids={COIN_FINISHES}
                    tiles={FINISH_TILES}
                    label={(id) => copy.finishes.items[id]}
                    prefs={prefs}
                    values={coin.finishes}
                    onSelect={(id) =>
                      update({
                        finishes: toggleInOrder<CoinFinish>(COIN_FINISHES, coin.finishes, id),
                      })
                    }
                    labelledBy={ids.finish}
                  />
                </div>
                <div>
                  <FieldLabel>{copy.accessories.label}</FieldLabel>
                  <CoinRow
                    prefix="acc"
                    ids={COIN_ACCESSORIES}
                    tiles={ACCESSORY_TILES}
                    label={(id) => copy.accessories.items[id]}
                    prefs={prefs}
                    values={coin.accessories}
                    onSelect={(id) =>
                      update({
                        accessories: toggleInOrder<CoinAccessory>(COIN_ACCESSORIES, coin.accessories, id),
                      })
                    }
                    labelledBy={ids.finish}
                  />
                  <Disclose open={coin.accessories.includes("two-tone")}>
                    <p className="pt-5 font-serif text-[1.1rem] font-light italic text-charcoal">
                      {copy.accessories.items["two-tone"]} — {copy.accessories.details["two-tone"]}
                    </p>
                  </Disclose>
                </div>
              </div>
            </Lazy>
          </section>
        </div>
      </Disclose>

      {/* ------------------------------- 04 · KUTU ------------------------------- */}
      <Disclose open={hasMetal}>
        <div className="pt-16 md:pt-24">
          <section id={`${ids.box}-stage`} aria-labelledby={ids.box} className="scroll-mt-28">
            <StageTitle id={ids.box} index="04" title={copy.stages.box.title} value={s.box ?? ""} hint={copy.stages.box.hint} />
            <Lazy open={hasMetal}>
              <CoinRow
                prefix="box"
                ids={COIN_BOXES}
                tiles={BOX_TILES}
                label={(id) => copy.box.items[id].name}
                prefs={prefs}
                value={coin.box}
                onSelect={(id) => update({ box: coin.box === id ? "" : id })}
                labelledBy={ids.box}
              />
            </Lazy>
            <Disclose open={!!coin.box}>
              {coin.box ? (
                <div className="pt-6 md:pt-8">
                  <p className="mb-5 font-serif text-[1.15rem] font-light italic text-charcoal">{copy.box.items[coin.box].detail}</p>
                  <Facts items={[[copy.box.fee, `+${formatTry(COIN_BOX_FEE_TRY[coin.box], locale)}`, true]]} />
                </div>
              ) : null}
            </Disclose>
          </section>
        </div>
      </Disclose>

      {/* ------------------------------- ÖZET ------------------------------------ */}
      <div className={clsx(hasSize && "pt-14 md:pt-16")}>
        <CoinSummary copy={copy} prefs={prefs} locale={locale} coin={coin} onEdit={edit} />
      </div>
    </div>
  );
}

/* ---------------------------------- parts ---------------------------------- */

/** Mounts its children the first time it opens (and keeps them), so a closed stage never spends a WebGL context. */
function Lazy({ open, children }: { open: boolean; children: React.ReactNode }) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  return mounted ? <>{children}</> : null;
}

function ErrorText({ children }: { children?: string }) {
  return children ? (
    <p role="alert" className="mt-4 text-[0.8125rem] text-[#9a3b2e]">
      {children}
    </p>
  ) : null;
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="label-caps mb-4 flex items-center gap-3 text-mute">{children}</p>;
}

/**
 * A hairline row of figures — the ruler numerals of the ring configurator, as facts.
 * A `live` figure changes with the order (it fades in softly, in a fixed-width slot so nothing around it moves).
 */
function Facts({ items }: { items: [label: string, value: string, accent?: boolean, live?: boolean][] }) {
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-5 border-t border-ink/10 pt-5 xl:gap-x-10">
      {items.map(([label, value, accent, live]) => (
        <div key={label} className={clsx(live && "min-w-[6.5rem]")}>
          <dt className="label-caps text-[0.6rem] text-mute">{label}</dt>
          <dd
            className={clsx(
              "mt-1.5 font-serif text-[1.45rem] font-light leading-none tabular-nums lining-nums",
              accent && "text-champagne-deep",
            )}
          >
            {live ? (
              <m.span key={value} className="inline-block" initial={{ opacity: 0.2 }} animate={{ opacity: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                {value}
              </m.span>
            ) : (
              value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * One row of turning objects. Items, stage and poster stills are derived once
 * from the catalogue ids, so the shared WebGL stage is built exactly once.
 */
function CoinRow<T extends string>({
  prefix,
  ids,
  tiles,
  label,
  prefs,
  value,
  values,
  onSelect,
  labelledBy,
}: {
  prefix: string;
  ids: readonly T[];
  tiles: Record<T, CoinTile>;
  label: (id: T) => string;
  prefs: Dictionary["request"]["preferences"];
  /** Single choice… */
  value?: string;
  /** …or several. */
  values?: readonly T[];
  onSelect: (id: T) => void;
  labelledBy: string;
}) {
  // Memoised on the visible text, so a re-render of the form never rebuilds the row.
  const names = ids.map(label).join("\u0000");
  const selectAria = prefs.selectAria;
  const items = useMemo<ObjectItem[]>(() => {
    const list = names.split("\u0000");
    return ids.map((id, i) => ({
      id,
      label: list[i],
      aria: fill(selectAria, { name: list[i] }),
      poster: coinPoster(`${prefix}-${id}`),
      posterSizes: prefix === "metal" ? "(min-width: 768px) 360px, 72vw" : undefined,
    }));
  }, [ids, prefix, names, selectAria]);
  const stage = useMemo<StageConfig>(
    () => ({ kind: "coin", tiles: ids.map((id) => tiles[id]), sharp: prefix === "metal" }),
    [ids, tiles, prefix],
  );
  const select = useCallback((id: string) => onSelect(id as T), [onSelect]);
  return (
    <ObjectRow
      items={items}
      selectedId={values ? undefined : (value ?? "")}
      selectedIds={values}
      onSelect={select}
      stage={stage}
      labelledBy={labelledBy}
      copy={{ select: prefs.select, selected: prefs.selected, swipe: prefs.swipe }}
    />
  );
}
