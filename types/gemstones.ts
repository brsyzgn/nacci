import type { Locale } from "@/lib/i18n";
import type { Stone } from "@/types/bespoke";

/** Silhouettes the maison works with. */
export type GemCut =
  | "round"
  | "oval"
  | "emerald"
  | "pear"
  | "marquise"
  | "cushion"
  | "radiant"
  | "princess"
  | "leonardo";

/** Colour families. Diamonds dominate; the rest are deliberate accents. */
export type GemMaterial =
  | "diamond"
  | "ruby"
  | "sapphire"
  | "emerald"
  | "pink-diamond"
  | "yellow-diamond";

/** Composition tiers — each one is a separately curated arrangement. */
export type OrbitTier = "desktop" | "tablet" | "mobile";

export interface GemProperty {
  label: string;
  value: string;
}

/** Everything a visitor reads about a stone, in one language. GENERAL gemology only. */
export interface GemCopy {
  /** Card title, e.g. "Round Brilliant" or "Yakut". */
  name: string;
  /** Hover label, line 1, e.g. "PIRLANTA" or "YAKUT". */
  shortLabel: string;
  /** Hover label, line 2, e.g. "Round Brilliant" or "Doğal Değerli Taş". */
  subLabel: string;
  /** Card eyebrow, e.g. "Pırlanta" or "Doğal Değerli Taş". */
  category: string;
  /** Screen-reader name, e.g. "Round Brilliant pırlanta". */
  ariaName: string;
  /** Text carried into the request form ("Tercih edilen taş"). */
  formLabel: string;
  properties: GemProperty[];
  description: string;
}

/** One entry of the gemstone catalogue (data/gemstones.ts). */
export interface GemstoneConfig {
  /** Stable id. Also the asset file name: `/images/gems/<id>.webp` (+ `-master`). */
  id: string;
  cut: GemCut;
  material: GemMaterial;
  /** Which of the request form's stone options this maps to. */
  stone: Stone;
  /** Reuse another stone's artwork (e.g. a smaller twin of the same cut). Defaults to `id`. */
  assetId?: string;
  /** Animation-weight asset override (transparent WebP/PNG, square, ≥ 768 px). */
  orbitSrc?: string;
  /** Large asset for the detail card (transparent WebP/PNG, square, 1536–2048 px). */
  detailSrc?: string;
  orbit: {
    /** Relative size at the front of the orbit. 1 = the largest stone. */
    size: number;
    /** Resting tilt of the stone, degrees. */
    rotation: number;
    /** Vertical float amplitude in px at front scale (a few px — never more). */
    float: number;
    /** 0–1 phase for the float / sway so stones never move in unison. */
    phase: number;
  };
}

/** A catalogue entry resolved for one locale. */
export interface Gemstone {
  id: string;
  cut: GemCut;
  material: GemMaterial;
  stone: Stone;
  /** Resolved asset paths, or `null` while the stone renders as vector art. */
  orbitSrc: string | null;
  detailSrc: string | null;
  copy: GemCopy;
  size: number;
  rotation: number;
  float: number;
  phase: number;
}

/** A gemstone plus where it sits on each tier's ring (0–1). Absent tier = not shown there. */
export interface OrbitStoneSpec extends Gemstone {
  placement: Partial<Record<OrbitTier, number>>;
}

export type { Locale };
