import {
  COIN_SPECS,
  type CoinAccessory,
  type CoinBox,
  type CoinFinish,
  type CoinMetal,
  type CoinSize,
} from "@/lib/bespoke/coin";
import type { CoinTile } from "../configurator/stage/coin-engine";

/**
 * How each coin option looks under the studio lights — the ONLY thing that
 * differs between the objects in a row. Reflectances are linear RGB.
 */

const SILVER: [number, number, number] = [0.95, 0.95, 0.93];
const BRASS: [number, number, number] = [0.9, 0.7, 0.36];
const GOLD: [number, number, number] = [1.0, 0.77, 0.33];

/** The 4 cm coin's thickness, used wherever size is not what is being compared. */
const THICK = (COIN_SPECS["4cm"].thicknessMm / COIN_SPECS["4cm"].diameterMm) * 1.8;
const BASE_SIZE = 0.9;

const thick = (size: CoinSize) => (COIN_SPECS[size].thicknessMm / COIN_SPECS[size].diameterMm) * 1.8;

/** Diameters read in true order (3 : 4 : 7), compressed a little so the smallest is never lost. */
const SIZE_VIEW: Record<CoinSize, number> = { "3cm": 0.5, "4cm": 0.66, "7cm": 1 };

export const SIZE_TILES: Record<CoinSize, CoinTile> = {
  "3cm": { kind: "coin", f0: SILVER, rough: 0.09, size: SIZE_VIEW["3cm"], thick: thick("3cm") },
  "4cm": { kind: "coin", f0: SILVER, rough: 0.09, size: SIZE_VIEW["4cm"], thick: thick("4cm") },
  "7cm": { kind: "coin", f0: SILVER, rough: 0.09, size: SIZE_VIEW["7cm"], thick: thick("7cm") },
};

const base = { kind: "coin", size: BASE_SIZE, thick: THICK } as const;

export const METAL_TILES: Record<CoinMetal, CoinTile> = {
  silver: { ...base, f0: SILVER, rough: 0.09 },
  brass: { ...base, f0: BRASS, rough: 0.09 },
};

export const FINISH_TILES: Record<CoinFinish, CoinTile> = {
  "gold-plating": { ...base, f0: GOLD, rough: 0.05 },
  "nickel-chrome": { ...base, f0: [0.8, 0.83, 0.88], rough: 0.03 },
  "silver-oxide": { ...base, f0: [0.93, 0.93, 0.92], field: [0.15, 0.15, 0.16], rough: 0.1 },
  enamel: { ...base, f0: SILVER, rough: 0.08, enamel: [0.012, 0.05, 0.24] },
};

export const ACCESSORY_TILES: Record<CoinAccessory, CoinTile> = {
  "necklace-loop": { ...base, size: 0.82, f0: SILVER, rough: 0.09, loop: true },
  "pin-back": { ...base, f0: SILVER, rough: 0.09, pin: true },
  "two-tone": { ...base, f0: GOLD, field: SILVER, rough: 0.07 },
};

export const BOX_TILES: Record<CoinBox, CoinTile> = {
  mahogany: { kind: "box", f0: SILVER, rough: 0, wood: [0.2, 0.052, 0.03], gloss: 0.9, grain: 0.7 },
  mdf: { kind: "box", f0: SILVER, rough: 0, wood: [0.52, 0.46, 0.38], gloss: 0.18, grain: 0 },
};

/** Static stills (loading state and no-WebGL fallback) — rendered from the same shaders. */
export const coinPoster = (key: string) => `/images/coin/${key}.webp`;

/** Where each still looks at the object (radians): the pin only shows from behind. */
export const POSTER_ANGLE: Record<string, number> = { "acc-pin-back": 2.75 };

if (process.env.NODE_ENV !== "production") {
  (globalThis as Record<string, unknown>).__coinTiles = {
    ...Object.fromEntries(Object.entries(SIZE_TILES).map(([k, v]) => [`size-${k}`, v])),
    ...Object.fromEntries(Object.entries(METAL_TILES).map(([k, v]) => [`metal-${k}`, v])),
    ...Object.fromEntries(Object.entries(FINISH_TILES).map(([k, v]) => [`finish-${k}`, v])),
    ...Object.fromEntries(Object.entries(ACCESSORY_TILES).map(([k, v]) => [`acc-${k}`, v])),
    ...Object.fromEntries(Object.entries(BOX_TILES).map(([k, v]) => [`box-${k}`, v])),
    angles: POSTER_ANGLE,
  };
}
