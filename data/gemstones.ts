import type { Locale } from "@/lib/i18n";
import type {
  GemCopy,
  GemCut,
  GemMaterial,
  GemProperty,
  Gemstone,
  GemstoneConfig,
  OrbitStoneSpec,
  OrbitTier,
} from "@/types/gemstones";

/**
 * GEMSTONE CATALOGUE — one source of truth
 * -----------------------------------------------------------------------------
 * This module feeds the orbit image, the hover label, the detail card, the
 * screen-reader names and the hand-off into the bespoke request form.
 *
 * GOING LIVE WITH REAL STONE PHOTOGRAPHY
 *   Per stone, two transparent WebP/PNG files on a SQUARE canvas (stone centred,
 *   ~8 % padding, no baked-in shadow, no white/black fringe):
 *     /public/images/gems/<id>.webp          orbit asset   — 768 × 768 px
 *     /public/images/gems/<id>-master.webp   detail asset  — currently 1024 × 1024 px
 *                                            (AI-generated, see report; swap in 1536+ when available)
 *   `GEM_ASSETS.ready = true` switches the whole catalogue to these files. (Or set `orbitSrc` / `detailSrc` on a
 *   single entry to switch one stone at a time.) Until then every stone renders
 *   as faceted vector art (components/hero/GemArt) — a stand-in, not artwork.
 *
 * DATA ACCURACY
 *   Everything below is GENERAL gemology (a cut, a mineral). Nothing describes a
 *   specific physical stone: no carat, clarity, colour grade, certificate,
 *   origin, treatment, size or price. The card says so.
 *
 * WHY THERE IS NO PER-STONE `speed`
 *   All stones share one angular velocity so the composition's spacing is kept
 *   forever. Life comes from `float`, `phase`, `rotation` and the depth sway.
 */
export const GEM_ASSETS = {
  ready: true,
  dir: "/images/gems",
  ext: "webp",
} as const;

type L<T> = Record<Locale, T>;
const l = <T,>(en: T, tr: T): L<T> => ({ en, tr });
const prop = (label: string, value: string): GemProperty => ({ label, value });

/* ----------------------------- diamond cuts ------------------------------ */

interface CutInfo {
  name: L<string>;
  properties: L<GemProperty[]>;
  description: L<string>;
}

const hard10 = l(prop("Hardness", "10 Mohs"), prop("Sertlik", "10 Mohs"));

const cuts: Record<GemCut, CutInfo> = {
  round: {
    name: l("Round Brilliant", "Round Brilliant"),
    properties: {
      en: [
        prop("Cut", "Round Brilliant"),
        prop("Facets", "57 / 58"),
        hard10.en,
        prop("Cut character", "Maximum light return"),
        prop("Brilliance", "Very high"),
      ],
      tr: [
        prop("Kesim", "Round Brilliant"),
        prop("Fasset", "57 / 58"),
        hard10.tr,
        prop("Kesim karakteri", "Maksimum ışık dönüşü"),
        prop("Parlaklık", "Çok yüksek"),
      ],
    },
    description: l(
      "The round brilliant is the classic diamond cut, proportioned to return as much light to the eye as the stone can give.",
      "Round Brilliant, taşın verebileceği ışığı göze en verimli biçimde geri döndürmek için geliştirilmiş klasik pırlanta kesimidir.",
    ),
  },
  oval: {
    name: l("Oval Cut", "Oval Cut"),
    properties: {
      en: [prop("Form", "Oval"), prop("Facet style", "Brilliant"), hard10.en, prop("Character", "Elongated, graceful outline")],
      tr: [prop("Form", "Oval"), prop("Fasset stili", "Brilliant"), hard10.tr, prop("Karakter", "Uzun, zarif siluet")],
    },
    description: l(
      "An oval brilliant keeps the fire of a round stone in a longer, more elegant outline. A soft bow-tie shadow is a natural trait of the form.",
      "Oval kesim, yuvarlak taşın ışığını daha uzun ve zarif bir siluette taşır. Hafif bir bow-tie gölgesi bu formun doğal bir özelliğidir.",
    ),
  },
  emerald: {
    name: l("Emerald Cut", "Emerald Cut"),
    properties: {
      en: [prop("Form", "Rectangular"), prop("Facet style", "Step cut"), hard10.en, prop("Character", "Hall-of-mirrors effect")],
      tr: [prop("Form", "Dikdörtgen"), prop("Fasset stili", "Step Cut"), hard10.tr, prop("Karakter", "Hall-of-Mirrors etkisi")],
    },
    description: l(
      "Long, flat steps give the emerald cut a quiet, architectural clarity — less sparkle, more mirrored depth.",
      "Emerald Cut, uzun ve düz basamaklı fasetleriyle parıltıdan çok sakin, mimari bir berraklık ve aynasal derinlik sunar.",
    ),
  },
  pear: {
    name: l("Pear Cut", "Pear Cut"),
    properties: {
      en: [prop("Form", "Teardrop"), prop("Facet style", "Brilliant"), hard10.en, prop("Character", "One point, one rounded end")],
      tr: [prop("Form", "Damla"), prop("Fasset stili", "Brilliant"), hard10.tr, prop("Karakter", "Tek sivri uç, yuvarlak taban")],
    },
    description: l(
      "The pear cut joins a rounded body to a single point — a teardrop outline that feels both classic and individual.",
      "Armut kesim, yuvarlak bir gövdeyi tek bir sivri uçla birleştirir; damla siluetiyle hem klasik hem özgün durur.",
    ),
  },
  marquise: {
    name: l("Marquise Cut", "Marquise Cut"),
    properties: {
      en: [prop("Form", "Long, pointed at both ends"), prop("Facet style", "Brilliant"), hard10.en, prop("Character", "Long, slender outline")],
      tr: [prop("Form", "Uzun, iki ucu sivri"), prop("Fasset stili", "Brilliant"), hard10.tr, prop("Karakter", "Uzun ve ince siluet")],
    },
    description: l(
      "The marquise draws the eye along its length: a slender, pointed outline with the brilliance of a classic cut.",
      "Markiz kesim, bakışı uzunluğu boyunca taşır: klasik bir kesimin parlaklığını ince ve sivri bir silüetle birleştirir.",
    ),
  },
  cushion: {
    name: l("Cushion Cut", "Cushion Cut"),
    properties: {
      en: [prop("Form", "Square or rectangular, soft corners"), prop("Facet style", "Brilliant"), hard10.en, prop("Character", "Soft corners, deep play of light")],
      tr: [prop("Form", "Yumuşak köşeli kare / dikdörtgen"), prop("Fasset stili", "Brilliant"), hard10.tr, prop("Karakter", "Yumuşak köşeler, yoğun ışık oyunu")],
    },
    description: l(
      "Softened corners and a pillowed outline give the cushion cut a romantic, vintage warmth.",
      "Yumuşatılmış köşeleri ve yastık siluetiyle Cushion Cut, romantik ve vintage bir sıcaklık taşır.",
    ),
  },
  radiant: {
    name: l("Radiant Cut", "Radiant Cut"),
    properties: {
      en: [prop("Form", "Rectangular, trimmed corners"), prop("Facet style", "Brilliant"), hard10.en, prop("Character", "Brilliant sparkle, cut corners")],
      tr: [prop("Form", "Kesik köşeli dikdörtgen"), prop("Fasset stili", "Brilliant"), hard10.tr, prop("Karakter", "Parlak ışıltı, kesik köşeler")],
    },
    description: l(
      "The radiant pairs the clean lines of a rectangle with brilliant faceting, for lively sparkle in a structured shape.",
      "Radiant Cut, dikdörtgenin temiz çizgilerini brilliant fasetlerle buluşturur; yapılı bir formda canlı bir ışıltı verir.",
    ),
  },
  leonardo: {
    name: l("Leonardo da Vinci Cut", "Leonardo da Vinci Kesim"),
    properties: {
      en: [prop("Form", "Round"), prop("Symmetry", "Five-fold"), hard10.en, prop("Character", "The atelier’s signature cut")],
      tr: [prop("Form", "Yuvarlak"), prop("Simetri", "Beşli"), hard10.tr, prop("Karakter", "Atölyenin imza kesimi")],
    },
    description: l(
      "A round stone whose facets gather into a five-fold star — the atelier’s signature cut, and the stone at the centre of its Leonardo da Vinci story.",
      "Fasetleri beşli bir yıldızda buluşan yuvarlak bir taş; atölyenin imza kesimi ve Leonardo da Vinci hikâyesinin merkezindeki taş.",
    ),
  },
  princess: {
    name: l("Princess Cut", "Princess Cut"),
    properties: {
      en: [prop("Form", "Square"), prop("Facet style", "Brilliant (modified)"), hard10.en, prop("Character", "Sharp corners, modern outline")],
      tr: [prop("Form", "Kare"), prop("Fasset stili", "Brilliant (modifiye)"), hard10.tr, prop("Karakter", "Keskin köşeler, modern siluet")],
    },
    description: l(
      "A square outline with sharp corners and brilliant faceting — a modern, graphic take on the diamond.",
      "Keskin köşeli kare silüet ve brilliant fasetler; pırlantaya modern ve grafik bir bakış.",
    ),
  },
};

/* ---------------------------- coloured stones ---------------------------- */

interface ColouredInfo {
  name: L<string>;
  category: L<string>;
  properties: L<GemProperty[]>;
  description: L<string>;
}

const precious = l("Natural Precious Stone", "Doğal Değerli Taş");

const coloured: Record<Exclude<GemMaterial, "diamond">, ColouredInfo> = {
  ruby: {
    name: l("Ruby", "Yakut"),
    category: precious,
    properties: {
      en: [prop("Stone", "Ruby"), prop("Mineral", "Corundum"), prop("Colour", "Deep red"), prop("Hardness", "9 Mohs"), prop("Character", "Intense colour, high durability")],
      tr: [prop("Taş", "Yakut"), prop("Mineral", "Korindon"), prop("Renk", "Derin kırmızı"), prop("Sertlik", "9 Mohs"), prop("Karakter", "Yoğun renk ve yüksek dayanıklılık")],
    },
    description: l(
      "Ruby is known for its intense reds and strong character — one of the most iconic precious stones in high jewelry.",
      "Yakut, yoğun kırmızı tonları ve güçlü karakteriyle yüksek mücevherat dünyasının en ikonik değerli taşlarından biridir.",
    ),
  },
  sapphire: {
    name: l("Sapphire", "Safir"),
    category: precious,
    properties: {
      en: [prop("Stone", "Sapphire"), prop("Mineral", "Corundum"), prop("Colour", "Deep blue"), prop("Hardness", "9 Mohs"), prop("Character", "Deep colour, timeless presence")],
      tr: [prop("Taş", "Safir"), prop("Mineral", "Korindon"), prop("Renk", "Derin mavi"), prop("Sertlik", "9 Mohs"), prop("Karakter", "Derin renk, zamansız duruş")],
    },
    description: l(
      "Sapphire is most loved in deep blue — a precious stone with a calm, timeless presence and excellent durability.",
      "Safir, en çok derin mavi tonlarıyla sevilir; sakin, zamansız bir duruşu ve yüksek dayanıklılığı olan değerli bir taştır.",
    ),
  },
  emerald: {
    name: l("Emerald", "Zümrüt"),
    category: precious,
    properties: {
      en: [prop("Stone", "Emerald"), prop("Mineral", "Beryl"), prop("Colour", "Deep green"), prop("Hardness", "7.5–8 Mohs"), prop("Character", "Natural inclusions are part of its character")],
      tr: [prop("Taş", "Zümrüt"), prop("Mineral", "Beril"), prop("Renk", "Derin yeşil"), prop("Sertlik", "7,5–8 Mohs"), prop("Karakter", "Doğal içerikler karakterinin parçasıdır")],
    },
    description: l(
      "Emerald is recognised by its deep green; the fine natural traces within are often regarded as part of its character.",
      "Zümrüt, derin yeşil rengiyle tanınır; iç yapısındaki ince doğal izler çoğu zaman karakterinin bir parçası sayılır.",
    ),
  },
  "pink-diamond": {
    name: l("Pink Diamond", "Pembe Pırlanta"),
    category: l("Fancy Colour Diamond", "Renkli Pırlanta"),
    properties: {
      en: [prop("Stone", "Diamond"), prop("Colour", "Fancy pink"), hard10.en, prop("Character", "Diamond brilliance, rare colour")],
      tr: [prop("Taş", "Pırlanta"), prop("Renk", "Fantezi pembe"), hard10.tr, prop("Karakter", "Pırlanta parlaklığı, nadir renk")],
    },
    description: l(
      "A pink diamond keeps the brilliance of a diamond and adds a delicate, rare colour.",
      "Pembe pırlanta, pırlantanın parlaklığını korurken ona zarif ve nadir bir renk katar.",
    ),
  },
  "yellow-diamond": {
    name: l("Yellow Diamond", "Sarı Pırlanta"),
    category: l("Fancy Colour Diamond", "Renkli Pırlanta"),
    properties: {
      en: [prop("Stone", "Diamond"), prop("Colour", "Fancy yellow"), hard10.en, prop("Character", "Diamond brilliance, warm colour")],
      tr: [prop("Taş", "Pırlanta"), prop("Renk", "Fantezi sarı"), hard10.tr, prop("Karakter", "Pırlanta parlaklığı, sıcak renk")],
    },
    description: l(
      "A yellow diamond joins diamond brilliance to a warm, luminous colour.",
      "Sarı pırlanta, pırlanta parlaklığını sıcak ve ışıklı bir renkle birleştirir.",
    ),
  },
};

const diamondWord = l("Diamond", "Pırlanta");

function buildCopy(cut: GemCut, material: GemMaterial, locale: Locale): GemCopy {
  if (material === "diamond") {
    const info = cuts[cut];
    const name = info.name[locale];
    const word = diamondWord[locale];
    return {
      name,
      shortLabel: word.toLocaleUpperCase(locale),
      // Cut names are English terms of art everywhere — uppercase them as English (a Turkish locale would dot the i).
      subLabel: name.toUpperCase(),
      category: word,
      ariaName: `${name} ${locale === "tr" ? "pırlanta" : "diamond"}`,
      formLabel: `${name} ${word}`,
      properties: info.properties[locale],
      description: info.description[locale],
    };
  }
  const info = coloured[material];
  const name = info.name[locale];
  return {
    name,
    shortLabel: name.toLocaleUpperCase(locale),
    subLabel: info.category[locale],
    category: info.category[locale],
    ariaName: name,
    formLabel: name,
    properties: info.properties[locale],
    description: info.description[locale],
  };
}

/* -------------------------------- catalogue ------------------------------- */

const g = (
  id: string,
  cut: GemCut,
  material: GemMaterial,
  stone: GemstoneConfig["stone"],
  size: number,
  rotation: number,
  float: number,
  phase: number,
  assetId?: string,
): GemstoneConfig => ({ id, cut, material, stone, assetId, orbit: { size, rotation, float, phase } });

export const gemstones: readonly GemstoneConfig[] = [
  g("round-brilliant", "round", "diamond", "diamond", 1, 0, 3, 0.0),
  g("marquise-diamond", "marquise", "diamond", "diamond", 0.78, -24, 2.5, 0.31),
  g("emerald-cut-diamond", "emerald", "diamond", "diamond", 0.92, 12, 3, 0.62),
  g("sapphire", "cushion", "sapphire", "sapphire", 0.8, 8, 2.5, 0.14),
  g("pear-diamond", "pear", "diamond", "diamond", 0.88, 28, 3, 0.77),
  g("cushion-diamond", "cushion", "diamond", "diamond", 0.96, -10, 3.5, 0.46),
  g("ruby", "oval", "ruby", "ruby", 0.82, -18, 2.5, 0.93),
  g("oval-diamond", "oval", "diamond", "diamond", 1, 16, 3.5, 0.22),
  g("princess-diamond", "princess", "diamond", "diamond", 0.76, 15, 2.5, 0.55),
  g("radiant-diamond", "radiant", "diamond", "diamond", 0.9, -8, 3, 0.08),
  g("emerald", "emerald", "emerald", "emerald", 0.84, -14, 2.5, 0.68),
  g("round-brilliant-small", "round", "diamond", "diamond", 0.72, 22, 2, 0.39, "round-brilliant"),
  g("pink-diamond", "pear", "pink-diamond", "colored-diamond", 0.8, -30, 2.5, 0.84),
  g("leonardo-da-vinci-cut", "leonardo", "diamond", "diamond", 1, 0, 3, 0.17),
  g("yellow-diamond", "radiant", "yellow-diamond", "colored-diamond", 0.78, 10, 2.5, 0.51),
];

/**
 * Which stones appear in each tier, in orbit order. Placements are spread
 * evenly, so the order IS the composition: diamonds lead, colour punctuates.
 * Tablet and mobile are curated subsets — never a shrunken desktop.
 */
export const orbitLayouts: Record<OrbitTier, readonly string[]> = {
  desktop: gemstones.map((s) => s.id),
  tablet: [
    "round-brilliant",
    "emerald-cut-diamond",
    "sapphire",
    "pear-diamond",
    "cushion-diamond",
    "ruby",
    "oval-diamond",
    "leonardo-da-vinci-cut",
    "radiant-diamond",
  ],
  mobile: [
    "round-brilliant",
    "emerald-cut-diamond",
    "sapphire",
    "pear-diamond",
    "ruby",
    "oval-diamond",
    "leonardo-da-vinci-cut",
  ],
};

/** Orbit fraction where the first stone of each tier starts. */
const tierStart: Record<OrbitTier, number> = { desktop: 0.04, tablet: 0.07, mobile: 0.1 };

function resolveAssets(c: GemstoneConfig): { orbitSrc: string | null; detailSrc: string | null } {
  const base = `${GEM_ASSETS.dir}/${c.assetId ?? c.id}`;
  const ext = GEM_ASSETS.ext;
  return {
    orbitSrc: c.orbitSrc ?? (GEM_ASSETS.ready ? `${base}.${ext}` : null),
    detailSrc: c.detailSrc ?? (GEM_ASSETS.ready ? `${base}-master.${ext}` : null),
  };
}

const cache = new Map<Locale, readonly OrbitStoneSpec[]>();

/** Catalogue + layouts → the runtime list the orbit animates. Cached per locale. */
export function getOrbitStones(locale: Locale): readonly OrbitStoneSpec[] {
  const hit = cache.get(locale);
  if (hit) return hit;

  const ids = new Set(gemstones.map((s) => s.id));
  if (process.env.NODE_ENV !== "production") {
    for (const tier of Object.keys(orbitLayouts) as OrbitTier[]) {
      for (const id of orbitLayouts[tier]) {
        if (!ids.has(id)) throw new Error(`orbitLayouts.${tier}: unknown gemstone "${id}".`);
      }
    }
  }

  const specs = gemstones.map<OrbitStoneSpec>((c) => {
    const placement: OrbitStoneSpec["placement"] = {};
    (Object.keys(orbitLayouts) as OrbitTier[]).forEach((tier) => {
      const order = orbitLayouts[tier];
      const i = order.indexOf(c.id);
      if (i >= 0) placement[tier] = (tierStart[tier] + i / order.length) % 1;
    });
    const gem: Gemstone = {
      id: c.id,
      cut: c.cut,
      material: c.material,
      stone: c.stone,
      ...resolveAssets(c),
      copy: buildCopy(c.cut, c.material, locale),
      size: c.orbit.size,
      rotation: c.orbit.rotation,
      float: c.orbit.float,
      phase: c.orbit.phase,
    };
    return { ...gem, placement };
  });

  cache.set(locale, specs);
  return specs;
}
