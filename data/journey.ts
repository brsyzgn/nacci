import type { VisualKind } from "@/components/bespoke/JourneyVisual";

/**
 * THE source of truth for the Bespoke Journey slider.
 *
 * One entry = one chapter. The slider reads number, image, crop, alt text and
 * words from the SAME step object (see lib/process-steps.ts), so the counter,
 * the picture and the copy can never drift apart.
 *
 *  - `number`         shown in the big counter ("01 / 06" — the total is derived).
 *  - `slot`           the photograph. Its file (`src`), bilingual alt text and
 *                     art-direction brief live in data/images.ts; set `src`
 *                     there and the real photograph replaces the placeholder.
 *  - `objectPosition` per-step crop focus (CSS object-position). Rings, hands,
 *                     sketches and CAD never share the same focal point.
 *  - `visual`         what to draw while no photograph exists: a generated facet
 *                     field, or the animated vector sketch / CAD wireframe.
 *
 * Title / description / stage name are language-dependent: they live in
 * content/en.ts and content/tr.ts under `journey.stages`, matched by `id`.
 */
export interface ProcessStepDef {
  id: string;
  number: string;
  slot: string;
  objectPosition: string;
  visual: VisualKind;
}

export const processSteps: readonly ProcessStepDef[] = [
  // Focal points protect the subject if a frame ever crops tighter than 4:5.
  { id: "inspiration", number: "01", slot: "journey.inspiration", objectPosition: "50% 42%", visual: "inspiration" },
  { id: "consultation", number: "02", slot: "journey.consultation", objectPosition: "50% 46%", visual: "consultation" },
  { id: "sketch", number: "03", slot: "journey.sketch", objectPosition: "50% 40%", visual: "sketch" },
  { id: "cad", number: "04", slot: "journey.cad", objectPosition: "50% 38%", visual: "cad" },
  { id: "craft", number: "05", slot: "journey.setting", objectPosition: "58% 38%", visual: "craft" },
  { id: "finished", number: "06", slot: "journey.finished", objectPosition: "50% 36%", visual: "reveal" },
];
