import type { Dictionary } from "@/content/en";
import type { VisualKind } from "@/components/bespoke/JourneyVisual";
import { getImageSlot } from "@/data/images";
import { processSteps } from "@/data/journey";
import type { Locale } from "./i18n";

/** A fully resolved chapter: everything the slider shows comes from one object. */
export interface ProcessStep {
  id: string;
  number: string;
  /** Short stage name, e.g. "CAD & Modelling". */
  caption: string;
  title: string;
  description: string;
  /** Slot id in data/images.ts */
  slot: string;
  /** Photograph path, or `null` while a placeholder is shown. */
  image: string | null;
  alt: string;
  objectPosition: string;
  visual: VisualKind;
}

/** Merge the structural data (data/journey.ts) with the language of the page. */
export function buildProcessSteps(locale: Locale, dict: Dictionary): ProcessStep[] {
  return processSteps.map((def) => {
    const words = dict.journey.stages.find((s) => s.id === def.id);
    if (!words) throw new Error(`journey.stages has no entry for step "${def.id}" (${locale}).`);
    const slot = getImageSlot(def.slot);
    return {
      id: def.id,
      number: def.number,
      caption: words.caption,
      title: words.title,
      description: words.text,
      slot: def.slot,
      image: slot.src,
      alt: slot.alt[locale],
      objectPosition: def.objectPosition,
      visual: def.visual,
    };
  });
}
