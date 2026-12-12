import type { Dictionary } from "@/content/en";
import { UNDECIDED, type OptionDef } from "@/lib/bespoke/configurator";

export type Prefs = Dictionary["request"]["preferences"];

type FieldCopy = { label: string; summary?: string };

const fields = (p: Prefs) => p.fields as Record<string, FieldCopy>;
const options = (p: Prefs) => p.options as Record<string, string>;

export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");

export const metalName = (p: Prefs, id: string) => (p.metals as Record<string, string>)[id] ?? id;
export const stoneName = (p: Prefs, id: string) => (p.stones as Record<string, string>)[id] ?? id;
export const fieldLabel = (p: Prefs, fieldId: string) => fields(p)[fieldId]?.label ?? fieldId;

export function optionLabel(p: Prefs, opt: Pick<OptionDef, "id" | "labelId">): string {
  const o = options(p);
  return o[opt.labelId ?? opt.id] ?? opt.id;
}

/** Label for a stored value (`optionId`), whatever field it belongs to. */
export function valueLabel(p: Prefs, optionId: string, def?: OptionDef): string {
  return def ? optionLabel(p, def) : (options(p)[optionId] ?? optionId);
}

export const isUndecided = (id: string) => id === UNDECIDED;

/** "{value} ct preferred" etc. — falls back to the bare option label. */
export function summaryText(p: Prefs, fieldId: string, label: string): string {
  const tpl = fields(p)[fieldId]?.summary;
  return tpl ? fill(tpl, { value: label }) : label;
}
