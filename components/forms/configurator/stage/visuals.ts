import { GEM_ASSETS } from "@/data/gemstones";
import type { Metal } from "@/types/bespoke";
import type { GemstoneDef } from "@/lib/bespoke/configurator";
import type { RingMaterial } from "./ring-engine";
import type { GemTile } from "./gem-engine";

/**
 * How each metal responds to light — the ONLY thing that differs between the
 * five bands. `f0` is the metal's normal-incidence reflectance in linear RGB
 * (its colour); `rough` is its polish.
 */
export const METAL_VISUALS: Record<Metal, RingMaterial> = {
  "yellow-gold": { f0: [1.0, 0.77, 0.33], rough: 0.05 },
  "white-gold": { f0: [0.91, 0.9, 0.87], rough: 0.05 },
  "rose-gold": { f0: [0.96, 0.6, 0.5], rough: 0.06 },
  platinum: { f0: [0.67, 0.69, 0.73], rough: 0.1 },
  silver: { f0: [0.95, 0.95, 0.93], rough: 0.17 },
};

/** Pre-rendered stills of the same bands (fallback + loading state). */
export const metalPoster = (id: Metal) => `/images/materials/ring-${id}.webp`;

/** The homepage's own master photograph for a stone. */
export const gemMaster = (g: Pick<GemstoneDef, "asset">) => `${GEM_ASSETS.dir}/${g.asset}-master.${GEM_ASSETS.ext}`;

/** Each stone starts at its own angle and turns at its own, very slow pace (12–20 s). */
const GEM_MOTION: Record<string, Pick<GemTile, "phase" | "period">> = {
  diamond: { phase: 0.4, period: 17 },
  "colored-diamond": { phase: 2.3, period: 14 },
  emerald: { phase: 4.1, period: 19 },
  ruby: { phase: 1.2, period: 15.5 },
  sapphire: { phase: 5.2, period: 18 },
};

export const gemMotion = (id: string) => GEM_MOTION[id] ?? { phase: 0, period: 16 };
