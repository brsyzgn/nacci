import { UNDECIDED, getGemstone, getMaterial, type FieldDef } from "@/lib/bespoke/configurator";
import { fill, metalName, stoneName, summaryText, valueLabel, type Prefs } from "./labels";

export interface SelectionLines {
  /** e.g. ["18K Sarı Altın"] */
  metal: string[];
  /** e.g. ["Round Brilliant Elmas", "1.00 ct tercih", "G–H", "VS"] */
  stone: string[];
  /** Compact form shown beside the stage titles, e.g. "Sarı Altın · 18K". */
  metalInline: string;
  stoneInline: string;
}

const answered = (fields: readonly FieldDef[], selected: Record<string, string>) =>
  fields.filter((f) => selected[f.id] && selected[f.id] !== UNDECIDED);

/**
 * The customer's PREFERENCE summary. Only what has been chosen appears, and
 * "undecided" answers stay out of the way. Nothing here implies availability.
 */
export function buildSummary(
  prefs: Prefs,
  v: { metalPreference: string; metalOptions: Record<string, string>; stonePreference: string; stoneOptions: Record<string, string> },
): SelectionLines {
  const out: SelectionLines = { metal: [], stone: [], metalInline: "", stoneInline: "" };

  const metal = getMaterial(v.metalPreference);
  if (metal) {
    const name = metalName(prefs, metal.id);
    const fine = answered(metal.fields, v.metalOptions)[0];
    const fineLabel = fine ? valueLabel(prefs, v.metalOptions[fine.id], fine.options.find((o) => o.id === v.metalOptions[fine.id])) : "";
    out.metal = [fineLabel ? `${fineLabel} ${name}` : name];
    out.metalInline = fineLabel ? `${name} · ${fineLabel}` : name;
  }

  if (v.stonePreference === "other") {
    out.stone = [stoneName(prefs, "other")];
    out.stoneInline = out.stone[0];
  } else {
    const stone = getGemstone(v.stonePreference);
    if (stone) {
      const name = stoneName(prefs, stone.id);
      const bits: string[] = [];
      let head = name;
      for (const field of answered(stone.fields, v.stoneOptions)) {
        const def = field.options.find((o) => o.id === v.stoneOptions[field.id]);
        const label = valueLabel(prefs, v.stoneOptions[field.id], def);
        if (field.kind === "cut" && def && def.id !== "other") head = fill(prefs.summary.cutOf, { cut: label, stone: name });
        else bits.push(summaryText(prefs, field.id, label));
      }
      out.stone = [head, ...bits];
      out.stoneInline = out.stone.join(" · ");
    }
  }
  return out;
}
