"use client";

import { useId, useRef } from "react";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { getGemstone, getMaterial, pruneOptions, visibleCount } from "@/lib/bespoke/configurator";
import type { BespokeFormValues } from "@/lib/bespoke/schema";
import { FormField } from "../FormField";
import { Disclose } from "./Disclose";
import { GemstoneSelector } from "./GemstoneSelector";
import { MetalSelector } from "./MetalSelector";
import { OptionFields } from "./OptionFields";
import { SelectionSummary } from "./SelectionSummary";
import { StageTitle } from "./StageTitle";
import { stoneName } from "./labels";
import { buildSummary } from "./summary";

type Patch = Partial<BespokeFormValues>;

/**
 * STEP 04 — Malzeme ve taşlar, as a visual jewelry configurator.
 *
 *   choose metal → see it → choose purity → choose stone → see it
 *   → stone-specific preferences (revealed one at a time) → budget
 *
 * Everything visible is driven by `lib/bespoke/configurator.ts`; this file
 * never branches on a particular metal or stone.
 */
export function MaterialAndStoneStep({
  dict,
  values,
  update,
}: {
  dict: Dictionary;
  values: BespokeFormValues;
  /** Merges a patch into the form state (and wakes the anti-spam token). */
  update: (patch: Patch) => void;
}) {
  const prefs = dict.request.preferences;
  const metalTitleId = useId();
  const stoneTitleId = useId();

  const metalStage = useRef<HTMLElement>(null);
  const stoneStage = useRef<HTMLElement>(null);
  const metalBtn = useRef<HTMLButtonElement | null>(null);
  const stoneBtn = useRef<HTMLButtonElement | null>(null);
  const otherBtn = useRef<HTMLButtonElement | null>(null);

  const metal = getMaterial(values.metalPreference);
  const stone = getGemstone(values.stonePreference);
  const lines = buildSummary(prefs, values);
  const quiet = !values.metalPreference && !values.stonePreference;

  /* ------------------------------- handlers ------------------------------- */

  const chooseMetal = (id: string) => {
    if (values.metalPreference === id) return update({ metalPreference: "", metalOptions: {} });
    // A shared answer (gold → gold: 18K) survives the change; an invalid one is dropped.
    update({ metalPreference: id, metalOptions: pruneOptions("metal", id, values.metalOptions) });
  };

  const toggleMetalOption = (fieldId: string, optionId: string) => {
    const next = { ...values.metalOptions };
    if (next[fieldId] === optionId) delete next[fieldId];
    else next[fieldId] = optionId;
    update({ metalOptions: next });
  };

  const chooseStone = (id: string) => {
    // A manual choice replaces whatever the hero showcase pre-filled.
    if (values.stonePreference === id) return update({ stonePreference: "", stoneOptions: {}, stoneDetail: "" });
    update({ stonePreference: id, stoneOptions: pruneOptions("stone", id, values.stoneOptions), stoneDetail: "" });
  };

  const toggleStoneOption = (fieldId: string, optionId: string) => {
    const next = { ...values.stoneOptions };
    if (next[fieldId] === optionId) delete next[fieldId];
    else next[fieldId] = optionId;
    update({ stoneOptions: next });
  };

  const edit = (target: "metal" | "stone") => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stage = target === "metal" ? metalStage.current : stoneStage.current;
    const btn = target === "metal" ? metalBtn.current : (stoneBtn.current ?? otherBtn.current);
    stage?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    btn?.focus({ preventScroll: true });
  };

  /* -------------------------------- render -------------------------------- */

  return (
    <div className="space-y-16 md:space-y-24">
      {/* ------------------------------ 01 · METAL ------------------------------ */}
      <section ref={metalStage} aria-labelledby={metalTitleId} className="scroll-mt-28">
        <StageTitle id={metalTitleId} index="01" title={prefs.stages.metal} value={lines.metalInline} />
        <MetalSelector
          prefs={prefs}
          value={values.metalPreference}
          onSelect={chooseMetal}
          labelledBy={metalTitleId}
          selectedRef={(el) => {
            metalBtn.current = el;
          }}
        />
        <Disclose open={!!metal}>
          <div className="pt-6 md:pt-8">
            {metal ? (
              <OptionFields
                key={metal.family}
                fields={metal.fields}
                visibleCount={metal.fields.length}
                selected={values.metalOptions}
                onToggle={toggleMetalOption}
                prefs={prefs}
              />
            ) : null}
          </div>
        </Disclose>
      </section>

      {/* --------------------------- 02 · DEĞERLİ TAŞ --------------------------- */}
      <section
        ref={stoneStage}
        aria-labelledby={stoneTitleId}
        data-quiet={quiet}
        className={clsx(
          "scroll-mt-28 transition-opacity duration-[900ms] ease-luxe",
          quiet && "opacity-60 focus-within:opacity-100 hover:opacity-100",
        )}
      >
        <StageTitle id={stoneTitleId} index="02" title={prefs.stages.stone} value={lines.stoneInline} />
        <GemstoneSelector
          prefs={prefs}
          value={values.stonePreference}
          onSelect={chooseStone}
          labelledBy={stoneTitleId}
          selectedRef={(el) => {
            stoneBtn.current = el;
          }}
          otherRef={(el) => {
            otherBtn.current = el;
          }}
        />
        <Disclose open={!!stone}>
          <div className="pt-8 md:pt-10">
            {stone ? (
              <>
                <h4 className="mb-7 font-serif text-[1.9rem] font-light leading-none md:text-[2.3rem]">
                  {stoneName(prefs, stone.id)}
                </h4>
                <OptionFields
                  key={stone.id}
                  fields={stone.fields}
                  visibleCount={visibleCount(stone.fields, values.stoneOptions)}
                  selected={values.stoneOptions}
                  onToggle={toggleStoneOption}
                  prefs={prefs}
                  numbered
                />
              </>
            ) : null}
          </div>
        </Disclose>
      </section>

      {/* ------------------------------ SUMMARY ------------------------------ */}
      <SelectionSummary lines={lines} prefs={prefs} onEdit={edit} />

      {/* ------------------------------ BUDGET ------------------------------- */}
      <div className="border-t border-ink/15 pt-10">
        <FormField label={prefs.budget.label} optionalLabel={dict.request.optional}>
          {(aria) => (
            <input
              {...aria}
              type="text"
              value={values.budgetRange}
              onChange={(e) => update({ budgetRange: e.target.value })}
              placeholder={prefs.budget.placeholder}
              maxLength={80}
              autoComplete="off"
              className="field-input max-w-xl"
            />
          )}
        </FormField>
      </div>
    </div>
  );
}
