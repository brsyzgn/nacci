/**
 * Tiny cross-component channel: choosing a piece in the editorial index
 * pre-selects it in the request form without lifting state through the page.
 */
export const BESPOKE_SELECT_EVENT = "bespoke:select";

export interface BespokeSelectDetail {
  type: string;
}

export function announceBespokeType(type: string) {
  window.dispatchEvent(new CustomEvent<BespokeSelectDetail>(BESPOKE_SELECT_EVENT, { detail: { type } }));
}

/**
 * A gemstone chosen in the hero showcase ("Create with this stone") pre-fills
 * the request form. `stone` is one of the form's `STONES` ids; `detail` is the
 * display text of the specific stone/cut the visitor picked.
 */
export const BESPOKE_STONE_EVENT = "bespoke:stone";

export interface BespokeStoneDetail {
  stone: string;
  detail: string;
  /** Optional configurator pre-fills, as configurator option ids (e.g. cut "round", fancyColor "pink"). */
  options?: Record<string, string>;
}

export function announceBespokeStone(stone: string, detail: string, options?: Record<string, string>) {
  window.dispatchEvent(new CustomEvent<BespokeStoneDetail>(BESPOKE_STONE_EVENT, { detail: { stone, detail, options } }));
}
