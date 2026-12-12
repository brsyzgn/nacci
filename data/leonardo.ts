import type { LeonardoSectionContent } from "@/types/content";

/**
 * LEONARDO DA VINCI CUT — client-supplied, VERIFIED content only.
 * Nothing here may be invented. Leave `body: null` / `facts: []` / `verified:
 * false` until Diamond&Luxury provides approved text and specifications.
 * When `verified` is true and `body` exists, the page renders it in place of
 * the "Awaiting verified content" state.
 *
 * Section ids match `dictionary.leonardo.sections[].id`.
 */
export const leonardoContent: LeonardoSectionContent[] = [
  { id: "origin", body: null, facts: [], verified: false },
  { id: "geometry", body: null, facts: [], verified: false },
  { id: "cut", body: null, facts: [], verified: false },
  { id: "light", body: null, facts: [], verified: false },
  { id: "craft", body: null, facts: [], verified: false },
  { id: "signature", body: null, facts: [], verified: false },
];
