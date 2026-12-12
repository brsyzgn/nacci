import type { Locale } from "@/lib/i18n";

/**
 * IMAGE SLOTS
 * -----------------------------------------------------------------------------
 * Every photograph on the site is addressed through a named slot. To go live
 * with real photography:
 *   1. Put the master in /public/images/<key>.jpg (and `<key>-compact.jpg`
 *      where the slot's spec defines a separate < lg crop).
 *   2. Add the key to `supplied` below. That is all.
 *   3. Check `position` / `compactPosition` (CSS object-position) so the focal
 *      gemstone stays safe in every crop.
 * Until then, References / Maison slots render a quiet tonal plate (plus the
 * production spec when NEXT_PUBLIC_SHOW_IMAGE_BRIEFS=true); legacy slots render
 * the abstract facet field (components/ui/ImageSlot.tsx).
 *
 * The full production brief — campaign style, every slot's ratio, pixels,
 * subject, light and framing — lives in each slot's `spec` and in
 * docs/IMAGE_ASSETS.md.
 *
 * Later, this module is the single seam to replace with CMS/DB-backed content.
 */
export type SlotTone = "dark" | "light" | "warm";

/**
 * Production brief for one master image — the single source of truth for the
 * photographer / image-generation brief. Mirrored in docs/IMAGE_ASSETS.md.
 */
export interface AssetSpec {
  /** Short code used in briefs and file names, e.g. "REF-01". */
  code: string;
  /** Desktop (lg+) aspect ratio of the master. */
  ratio: string;
  /** Master pixel size. Never upscale a smaller file to reach this. */
  px: string;
  /** Separate crop for < lg viewports, where the frame ratio differs. */
  compact?: { ratio: string; px: string; note: string };
  subject: string;
  background: string;
  light: string;
  /** Where the hero gemstone / focal point sits and what must never be cropped. */
  framing: string;
  purpose: string;
}

export interface ImageSlotConfig {
  id: string;
  /** Public path or absolute URL. `null` = not supplied yet. */
  src: string | null;
  /** Dedicated < lg crop (see AssetSpec.compact). `null` = reuse `src`. */
  compactSrc: string | null;
  alt: Record<Locale, string>;
  /** Quiet editorial caption (optional, shown where a layout has room). */
  caption?: Record<Locale, string>;
  /** CSS object-position — keep the focal point safe in every crop. */
  position: string;
  /** object-position below lg (defaults to `position`). */
  compactPosition?: string;
  tone: SlotTone;
  /**
   * How an empty slot renders:
   *  - "facet": abstract facet field (legacy sections)
   *  - "plate": quiet tonal plate — used for References / Maison, where
   *    abstract geometry would undermine the high-jewelry impression.
   */
  placeholder: "facet" | "plate";
  /** next/image quality; must be listed in next.config `images.qualities`. */
  quality?: number;
  /** Deterministic seed for the placeholder facet field. */
  seed: number;
  /** Art-direction brief for the photographer / retoucher. */
  brief: string;
  spec?: AssetSpec;
}

/**
 * ASSET REGISTRY
 * -----------------------------------------------------------------------------
 * Master images live in /public/images/<key>.jpg (+ `<key>-compact.jpg` where a
 * slot defines a dedicated < lg crop). When a file is delivered, add its key
 * here — nothing else needs to change. See docs/IMAGE_ASSETS.md.
 */
const supplied = new Set<string>([
  "references/celeste",
  "references/celeste-compact",
  "references/rosee",
  "references/rosee-compact",
  "references/aurore",
  "references/aurore-compact",
  "references/pave",
  "references/pave-compact",
  "references/eclat",
  "references/rubis",
  "references/saphir",
  "references/emeraude",
  "maison/maison-01-loupe",
  "maison/maison-03-sketch",
  "maison/maison-03-sketch-compact",
  "maison/maison-04-inspection",
  "maison/maison-04-inspection-compact",
  "maison/maison-05-selection",
  "maison/maison-05-selection-compact",
  "maison/maison-06-cad",
  "maison/maison-06-cad-compact",
  "maison/maison-07-setting",
  "maison/maison-07-setting-compact",
  "maison/maison-08-polishing",
  "maison/maison-08-polishing-compact",
  "maison/maison-09-finished",
  "maison/maison-09-finished-compact",
  "intro/engagement",
  "intro/wedding",
  "intro/diamond",
  "intro/necklace",
  "intro/bracelet",
  "intro/earrings",
  "intro/original",
  "journey/inspiration",
  "journey/finished",
  "journey/setting",
  "journey/consultation",
  "journey/sketch",
  "journey/cad",
  // "leonardo/portrait",  ← uncomment once the licensed scan is in public/images/leonardo/portrait.jpg
]);

let seedCounter = 3;
function slot(
  id: string,
  tone: SlotTone,
  brief: string,
  en: string,
  tr: string,
  position = "50% 50%",
): ImageSlotConfig {
  seedCounter += 7;
  return { id, src: null, compactSrc: null, alt: { en, tr }, position, tone, placeholder: "facet", seed: seedCounter, brief };
}

interface PhotoInput {
  id: string;
  /** File key under /public/images, e.g. "references/celeste". */
  key: string;
  tone: SlotTone;
  spec: AssetSpec;
  alt: Record<Locale, string>;
  caption?: Record<Locale, string>;
  position: string;
  compactPosition?: string;
}

/** Art-directed master photograph slot (References / Maison). */
function photo({ id, key, tone, spec, alt, caption, position, compactPosition }: PhotoInput): ImageSlotConfig {
  seedCounter += 7; // keeps seeds of later facet slots stable
  const has = (k: string) => supplied.has(k);
  return {
    id,
    src: has(key) ? `/images/${key}.jpg` : null,
    compactSrc: has(key) && has(`${key}-compact`) ? `/images/${key}-compact.jpg` : null,
    alt,
    caption,
    position,
    compactPosition,
    tone,
    placeholder: "plate",
    quality: 85,
    seed: seedCounter,
    brief: `${spec.code} · ${spec.ratio} · ${spec.px} — ${spec.subject}`,
    spec,
  };
}

const list: ImageSlotConfig[] = [
  slot(
    "hero.macro",
    "dark",
    "Macro, 16:9 and 4:5 safe. Diamond table and crown facets catching a single raking light. Dark, quiet background. Focal point right of centre.",
    "Macro photograph of a diamond's facets catching a single raking light.",
    "Tek bir yandan gelen ışığı yakalayan elmas yüzeylerinin makro fotoğrafı.",
    "62% 50%",
  ),

  // Bespoke introduction — one per kind
  ...(
    [
      { id: "engagement", tone: "light" as const, en: "A solitaire engagement ring on pale stone.", tr: "Açık renkli taş üzerinde tektaş yüzük.", subject: "A platinum round-brilliant solitaire standing upright on pale limestone.", background: "Seamless ivory-to-champagne.", light: "Soft window light camera-left, small kicker upper right.", framing: "Ring slightly below centre, negative space above.", pos: "50% 60%" },
      { id: "wedding", tone: "warm" as const, en: "Two wedding bands on a matte surface.", tr: "Mat bir yüzey üzerinde iki alyans.", subject: "A platinum band and a slimmer champagne-gold band leaning together.", background: "Matte warm sand stone, seamless.", light: "Soft directional key camera-left, restrained reflections.", framing: "Both bands fully in frame, centred slightly low.", pos: "50% 55%" },
      { id: "diamond", tone: "dark" as const, en: "A diamond ring against dark velvet.", tr: "Koyu kadife üzerinde elmas yüzük.", subject: "A platinum oval-diamond halo ring on charcoal-black velvet.", background: "Dark velvet falling into black.", light: "One strip softbox camera-left.", framing: "Ring slightly below centre.", pos: "50% 55%" },
      { id: "necklace", tone: "light" as const, en: "A diamond pendant necklace resting on stone.", tr: "Taş üzerinde duran elmas kolye.", subject: "A pear-diamond pendant on a fine platinum chain pooling on a stone slab.", background: "Pale warm-grey stone, ivory ground.", light: "Soft window light camera-left.", framing: "Pendant sharp in the lower third, chain flowing up-left.", pos: "50% 50%" },
      { id: "bracelet", tone: "warm" as const, en: "A diamond bracelet, detail.", tr: "Elmas bilezik, detay.", subject: "A platinum diamond line bracelet curving across champagne stone, clasp visible.", background: "Warm champagne matte stone.", light: "Soft directional key camera-left.", framing: "Enters lower-left, clasp upper-right.", pos: "50% 50%" },
      { id: "earrings", tone: "light" as const, en: "A pair of diamond earrings.", tr: "Bir çift elmas küpe.", subject: "A symmetrical pair of platinum diamond drop earrings.", background: "Seamless ivory stone.", light: "Soft softbox camera-left.", framing: "Centred, mirrored, generous margin.", pos: "50% 50%" },
      { id: "original", tone: "dark" as const, en: "An unfinished original piece beside a sketch.", tr: "Bir çizimin yanında, tamamlanmamış özgün bir parça.", subject: "An unfinished platinum ring with an empty setting, a loose diamond and a pencil sketch on a dark slate bench.", background: "Black slate, cream paper.", light: "One warm directional light camera-left.", framing: "Ring, stone and sketch all visible.", pos: "50% 50%" },
    ] as const
  ).map((c, i) =>
    photo({
      id: `intro.${c.id}`,
      key: `intro/${c.id}`,
      tone: c.tone,
      position: c.pos,
      alt: { en: c.en, tr: c.tr },
      spec: {
        code: `INTRO-0${i + 1}`,
        ratio: "4:5",
        px: "864×1080",
        subject: c.subject,
        background: c.background,
        light: c.light,
        framing: c.framing,
        purpose: "Bespoke introduction — one image per kind (desktop stage + mobile thumbnail).",
      },
    }),
  ),

  // Journey
  photo({
    id: "journey.inspiration",
    key: "journey/inspiration",
    tone: "dark",
    position: "50% 50%",
    alt: { en: "A reference photograph held in a hand.", tr: "Elde tutulan bir referans fotoğrafı." },
    spec: {
      code: "JOURNEY-01",
      ratio: "4:5",
      px: "864×1080",
      subject: "A printed reference photograph of a solitaire ring on a dark desk, fingertips resting on its corner.",
      background: "Matte charcoal-black desk.",
      light: "One warm directional light camera-left.",
      framing: "The print is axis-aligned and centred; the animated selection overlay in StoryVisuals.tsx is drawn to these coordinates.",
      purpose: "Transformation strip + journey chapter 01 (reference).",
    },
  }),
  photo({
    id: "journey.sketch",
    key: "journey/sketch",
    tone: "warm",
    position: "50% 50%",
    alt: { en: "A pencil sketch of the ring on cream paper.", tr: "Krem kağıt üzerinde yüzüğün kurşun kalem çizimi." },
    spec: {
      code: "JOURNEY-03",
      ratio: "4:5",
      px: "864×1080",
      subject: "A graphite design sketch of the platinum round-brilliant solitaire in strict front elevation, with construction lines and dimension ticks.",
      background: "Warm cream drawing paper, flat top-down.",
      light: "Soft even daylight.",
      framing: "Ring on the vertical axis, same composition as the finished piece; the reveal overlay in StoryVisuals.tsx (SketchVisual) is drawn to these coordinates.",
      purpose: "Journey chapter 03 — design (and the transformation strip).",
    },
  }),
  photo({
    id: "journey.cad",
    key: "journey/cad",
    tone: "dark",
    position: "50% 50%",
    alt: { en: "A CAD model of the ring, wireframe turning solid.", tr: "Tel kafesten katıya dönüşen yüzüğün CAD modeli." },
    spec: {
      code: "JOURNEY-04",
      ratio: "4:5",
      px: "864×1080",
      subject: "The same solitaire as a CAD viewport: champagne wireframe on the left half of the band, solid brushed platinum on the right.",
      background: "Charcoal-black viewport with a fine champagne construction grid.",
      light: "Soft studio render light.",
      framing: "Ring on the vertical axis; the wireframe-to-solid overlay in StoryVisuals.tsx (CadVisual) is drawn to these coordinates.",
      purpose: "Journey chapter 04 — CAD modelling (and the transformation strip).",
    },
  }),
  photo({
    id: "journey.setting",
    key: "journey/setting",
    tone: "dark",
    position: "50% 45%",
    alt: { en: "A craftsman setting a diamond by hand.", tr: "Elmasını elle mıhlayan bir usta." },
    spec: {
      code: "JOURNEY-05",
      ratio: "4:5",
      px: "864×1080",
      subject: "Macro: a platinum solitaire in a ring clamp, a prong pusher closing one prong over the diamond; fingertips only, no face.",
      background: "Dark jeweler's bench, warm black.",
      light: "One warm directional light camera-left.",
      framing: "Stone upper-middle with dark negative space; the overlay in StoryVisuals.tsx (SettingVisual) is drawn to these coordinates.",
      purpose: "Journey chapter 05 — production.",
    },
  }),
  photo({
    id: "journey.finished",
    key: "journey/finished",
    tone: "light",
    position: "50% 50%",
    alt: { en: "The finished bespoke ring.", tr: "Tamamlanmış özel tasarım yüzük." },
    spec: {
      code: "JOURNEY-04",
      ratio: "4:5",
      px: "864×1080",
      subject: "A platinum round-brilliant solitaire in strict front elevation, matching the sketch and CAD composition.",
      background: "Seamless warm ivory-to-champagne.",
      light: "Soft softbox camera-left, small kicker upper right.",
      framing: "Ring centred on the vertical axis; the overlay in StoryVisuals.tsx is drawn to these coordinates.",
      purpose: "Transformation strip + journey chapter (finished piece).",
    },
  }),

  // Maison — the story behind the work: atelier, materials, hands, process.
  // Directed as ONE series: dark cinematic atelier, a single directional source,
  // hands / tools / stone only (no faces). Palette: black, ivory, champagne,
  // platinum, warm grey. See docs/IMAGE_ASSETS.md.
  photo({
    id: "maison.portrait",
    key: "maison/maison-01-loupe",
    tone: "dark",
    position: "50% 42%",
    alt: {
      en: "A jeweler's hands examining a diamond through a loupe at a dark atelier bench.",
      tr: "Karanlık bir atölye tezgâhında, büyüteçle bir elması inceleyen kuyumcu elleri.",
    },
    caption: { en: "Stone inspection", tr: "Taş incelemesi" },
    spec: {
      code: "MAISON-01",
      ratio: "3:4",
      px: "2400×3200",
      subject: "A jeweler's hands bring a loupe to one loose diamond held in precision tweezers. No face; shoulders and below only.",
      background: "Deep warm black atelier bench, out of focus; a hint of tools and a leather mat, nothing bright.",
      light: "One small directional source from upper left. The diamond is the brightest point; hands fall into rich shadow; champagne rim light on the loupe metal.",
      framing: "Diamond in the upper third, slightly left of centre; loupe and tweezers lead the eye to it. Keep 15% black margin on all sides.",
      purpose: "Hero image of the Maison section — answers 'why Diamond&Luxury can make this'.",
    },
  }),
  // Craftsmanship strip — seven chapters, desktop 4:3 horizontal film strip,
  // mobile 4:5 snap carousel (a dedicated 4:5 crop is required).
  ...(
    [
      {
        stage: "sketch",
        code: "MAISON-03",
        tone: "light" as const,
        en: "A hand sketching a ring in graphite on ivory paper.",
        tr: "Fildişi kâğıda grafitle yüzük çizen bir el.",
        subject: "A hand drawing a ring in graphite on ivory paper; pencil tip and first lines in crisp focus.",
        background: "Warm ivory paper and pale stone desk.",
        light: "Soft side light from a window, long gentle shadow of the hand. Warm, quiet.",
        framing: "Pencil tip and the drawn ring at the right-of-centre third. Wrist enters from the left.",
        pos: "58% 50%",
        cpos: "62% 50%",
      },
      {
        stage: "inspection",
        code: "MAISON-04",
        tone: "dark" as const,
        en: "A diamond examined under a loupe.",
        tr: "Büyüteç altında incelenen bir elmas.",
        subject: "Extreme macro: diamond held in tweezers under a loupe, facets fully sharp, loupe barrel soft in foreground.",
        background: "Deep warm black, no visible environment.",
        light: "Single directional source, tight reflections on the loupe rim, diamond fire restrained and precise.",
        framing: "Diamond in the right third with space on the left; never cropped.",
        pos: "62% 50%",
        cpos: "58% 50%",
      },
      {
        stage: "selection",
        code: "MAISON-05",
        tone: "dark" as const,
        en: "Tweezers selecting one stone from a tray of loose diamonds.",
        tr: "Bir tepsideki gevşek elmaslar arasından taş seçen cımbız.",
        subject: "Tweezers lifting one diamond from a small group of loose diamonds on a dark matte tray.",
        background: "Black slate or matte charcoal surface, smooth and unmarked.",
        light: "Low raking light so each stone catches a single point of light; lifted stone brightest.",
        framing: "Lifted stone at the upper centre-right; tray stones fall off softly to the lower left.",
        pos: "56% 46%",
        cpos: "56% 46%",
      },
      {
        stage: "cad",
        code: "MAISON-06",
        tone: "dark" as const,
        en: "A ring model on a screen in a dark design studio.",
        tr: "Karanlık bir tasarım stüdyosunda ekranda bir yüzük modeli.",
        subject: "A 3D ring model on a monitor in a dark studio; a hand on a stylus. No face — hand and screen only.",
        background: "Dark studio, screen is the only light. Ring model rendered in platinum grey, restrained UI (no neon, no text readable).",
        light: "Cool-neutral screen glow kept very low; a faint champagne edge light on the hand.",
        framing: "Ring model in the left-centre of the screen; hand lower right.",
        pos: "45% 50%",
        cpos: "40% 50%",
      },
      {
        stage: "setting",
        code: "MAISON-07",
        tone: "dark" as const,
        en: "Prongs closing over a diamond during hand setting.",
        tr: "El ile mıhlama sırasında elması saran tırnaklar.",
        subject: "Macro of a setting tool closing a platinum prong over a diamond; metal and stone razor sharp.",
        background: "Black, out-of-focus bench.",
        light: "Single hard-edged directional source, specular line along the metal, diamond sparkle controlled.",
        framing: "Diamond and prong in the centre-right; tool enters from the upper left.",
        pos: "58% 50%",
        cpos: "54% 50%",
      },
      {
        stage: "polishing",
        code: "MAISON-08",
        tone: "warm" as const,
        en: "A platinum band polished to a mirror finish.",
        tr: "Ayna parlaklığına cilalanmış platin bir alyans.",
        subject: "A platinum ring band against a soft polishing wheel; the contact line glows with a mirror finish.",
        background: "Warm dark grey, soft focus; a trace of champagne bokeh. No sparks, no dust.",
        light: "Directional light along the band; mirror reflection of the light on the metal.",
        framing: "Ring at the centre-left, contact line in sharp focus.",
        pos: "42% 50%",
        cpos: "46% 50%",
      },
      {
        stage: "finished",
        code: "MAISON-09",
        tone: "dark" as const,
        en: "A finished ring inspected under a directional light.",
        tr: "Yönlü bir ışık altında son kontrolü yapılan tamamlanmış yüzük.",
        subject: "The finished ring held in tweezers at final inspection, turned toward the light. Different piece from the References set.",
        background: "Deep warm black, large negative space.",
        light: "One light, ring catches a fine highlight along the band and the stone.",
        framing: "Ring right of centre; negative space on the left. Never crop the stone.",
        pos: "60% 50%",
        cpos: "56% 50%",
      },
    ]
  ).map((c) =>
    photo({
      id: `craft.${c.stage}`,
      key: `maison/${c.code.toLowerCase()}-${c.stage}`,
      tone: c.tone,
      position: c.pos,
      compactPosition: c.cpos,
      alt: { en: c.en, tr: c.tr },
      spec: {
        code: c.code,
        ratio: "4:3",
        px: "2800×2100",
        compact: {
          ratio: "4:5",
          px: "1800×2250",
          note: "Re-composed vertical crop; do not letterbox. Subject stays centred with the same negative space.",
        },
        subject: c.subject,
        background: c.background,
        light: c.light,
        framing: c.framing,
        purpose: "Craftsmanship film strip (home › Ustalık) — a chapter of the Maison story.",
      },
    }),
  ),

  // Final CTA
  slot("final.cta", "dark", "Wide cinematic, 21:9 safe. A bespoke ring on dark stone lit from the side. Large negative space on the left for type.", "A bespoke ring on dark stone, lit from the side.", "Koyu taş üzerinde, yandan aydınlatılmış özel tasarım yüzük.", "70% 50%"),

  // Collections
  slot("collection.1", "light", "Portrait 4:5. Hero piece of the first collection.", "Collection I, hero piece.", "Koleksiyon I, ana parça.", "50% 50%"),
  slot("collection.2", "warm", "Portrait 4:5. Hero piece of the second collection.", "Collection II, hero piece.", "Koleksiyon II, ana parça.", "50% 50%"),
  slot("collection.3", "dark", "Portrait 4:5. Hero piece of the third collection.", "Collection III, hero piece.", "Koleksiyon III, ana parça.", "50% 50%"),

  // Contact
  // Both reuse delivered Maison masters (see MAISON-04 / MAISON-03). Swap `key` for dedicated
  // 2400px+ contact masters when they exist — see docs/IMAGE_ASSETS.md › CONTACT.
  photo({
    id: "contact.hero",
    key: "maison/maison-04-inspection",
    tone: "dark",
    position: "68% 56%",
    compactPosition: "62% 62%",
    alt: {
      en: "A single diamond held in precision tweezers against the dark of the atelier.",
      tr: "Atölyenin karanlığında, hassas bir cımbızla tutulan tek bir pırlanta.",
    },
    spec: {
      code: "CONTACT-01",
      ratio: "1:1 (desktop frame) · 4:5 (mobile)",
      px: "2400×2400 · 1800×2250",
      compact: { ratio: "4:5", px: "1800×2250", note: "Diamond and tweezer tips clear of every edge." },
      subject: "Extreme macro: one round brilliant held in precision tweezers, loupe soft in the foreground.",
      background: "Deep warm black, no props.",
      light: "One directional light; the stone returns controlled white fire, no starburst.",
      framing: "Diamond right of centre; tweezer tips enter lower right; negative space left.",
      purpose: "İletişim hero — the first image of the private consultation.",
    },
  }),
  photo({
    id: "contact.atelier",
    key: "maison/maison-03-sketch",
    tone: "warm",
    position: "70% 55%",
    compactPosition: "60% 60%",
    alt: {
      en: "A hand sketching a ring in graphite on ivory paper.",
      tr: "Fildişi kâğıt üzerinde kurşun kalemle yüzük çizen bir el.",
    },
    spec: {
      code: "CONTACT-02",
      ratio: "4:5",
      px: "2000×2500",
      subject: "A hand drawing a ring in graphite; the sketch is the focal point.",
      background: "Dark wood bench, ivory paper.",
      light: "One warm directional light camera-left.",
      framing: "Sketch lower right, pencil tip in sharp focus; no face.",
      purpose: "Private appointment section — design begins on paper.",
    },
  }),

  // References — finished high-jewelry pieces (portfolio). One campaign, one
  // photographer: see the campaign style in docs/IMAGE_ASSETS.md. Aspect ratios
  // follow the gallery layout in data/references.ts.
  ...(
    [
      {
        id: "celeste",
        code: "REF-01",
        tone: "dark" as const,
        ratio: "2:3",
        px: "2400×3600",
        compact: { ratio: "3:4", px: "1800×2400", note: "Same ring, tighter vertical crop — diamond still clear of every edge." },
        en: "A bespoke oval diamond ring photographed in extreme close-up against black.",
        tr: "Siyah zeminde, çok yakın çekimle özel tasarım oval pırlanta yüzük.",
        subject: "Oval diamond solitaire in a platinum / white-gold setting, extreme macro, three-quarter angle. THE hero piece of the collection.",
        background: "Pure deep black #050505, no props, no surface visible — only a faint reflection on the lower third.",
        light: "Large strip softbox camera-left, tiny specular kicker upper right. Crisp table reflection, realistic diamond fire kept controlled, deep shadows.",
        framing: "Diamond on the upper-right third, band sweeping down-left; strong negative space to the left and below. Diamond must never touch an edge.",
        purpose: "Main hero of the References gallery (large tall tile) and the home teaser. Must stop the scroll.",
        pos: "58% 38%",
        cpos: "56% 40%",
      },
      {
        id: "eclat",
        code: "REF-02",
        tone: "light" as const,
        ratio: "1:1",
        px: "2400×2400",
        en: "An emerald-cut diamond ring on warm ivory stone, composed architecturally.",
        tr: "Sıcak fildişi taş üzerinde, mimari bir kompozisyonla zümrüt kesim pırlanta yüzük.",
        subject: "Emerald-cut diamond ring, elongated step-cut facets clearly visible, standing upright like architecture.",
        background: "Warm ivory / pale stone, seamless, no props. Deliberate contrast to REF-01.",
        light: "Soft daylight-style from the left, a clean crisp highlight on the step facets, soft grounded shadow to the right.",
        framing: "Ring centred slightly high; 20% empty space around. Whole ring in frame.",
        purpose: "Right-hand counterpoint to REF-01: light + editorial against dark + dramatic.",
        pos: "50% 46%",
      },
      {
        id: "aurore",
        code: "REF-03",
        tone: "dark" as const,
        ratio: "3:2",
        px: "3000×2000",
        compact: { ratio: "4:3", px: "2000×1500", note: "Re-cropped so the pendant and a long curve of the chain remain readable on mobile." },
        en: "A high-jewelry diamond necklace on a dark ground with generous negative space.",
        tr: "Koyu zeminde, geniş boşluklu yüksek mücevher pırlanta kolye.",
        subject: "A diamond necklace laid in a quiet S-curve; centre stones sharp, lateral stones falling into soft focus.",
        background: "Matte warm black, a trace of smooth dark stone; no velvet texture, no props.",
        light: "Long strip light skimming from the left, selective sparkle only on the centre stones.",
        framing: "Centrepiece at the right third; empty black on the left for editorial negative space.",
        purpose: "Wide landscape tile of the gallery — necklace category.",
        pos: "62% 50%",
        cpos: "60% 50%",
      },
      {
        id: "rubis",
        code: "REF-04",
        tone: "dark" as const,
        ratio: "4:5",
        px: "2400×3000",
        en: "A ruby and diamond ring in a deep burgundy-black environment.",
        tr: "Derin bordo-siyah bir ortamda yakut ve pırlanta yüzük.",
        subject: "A ruby ring with diamond accents; the ruby shows saturated, restrained red — not glowing, not neon.",
        background: "Deep burgundy-black gradient, smooth and dark. No fabric, no petals.",
        light: "Controlled single source, ruby with a deep pigeon-blood body colour and one clean highlight; diamonds white and crisp.",
        framing: "Ruby at the upper centre; ring fully visible; shadow weight at the bottom.",
        purpose: "Colour accent in the gallery rhythm — ruby.",
        pos: "50% 42%",
      },
      {
        id: "saphir",
        code: "REF-05",
        tone: "dark" as const,
        ratio: "4:5",
        px: "2400×3000",
        en: "A sapphire ring on black with restrained royal-blue reflections.",
        tr: "Siyah zeminde, ölçülü kraliyet mavisi yansımalarıyla safir yüzük.",
        subject: "A cushion or oval sapphire ring with a diamond halo; a deep royal blue body, no washed-out light blue.",
        background: "Black, no props, faint floor reflection.",
        light: "Cool-neutral key from the right; blue shows only inside the stone, metal stays neutral platinum.",
        framing: "Sapphire in the upper centre; the band curves downward; negative space above.",
        purpose: "Second colour accent — sapphire.",
        pos: "50% 44%",
      },
      {
        id: "rosee",
        code: "REF-06",
        tone: "warm" as const,
        ratio: "2:3",
        px: "2400×3600",
        compact: { ratio: "3:4", px: "1800×2400", note: "Both earrings fully in frame; tighter vertical crop." },
        en: "A pair of diamond drop earrings on a warm champagne background.",
        tr: "Sıcak şampanya zeminde, bir çift pırlanta sarkıt küpe.",
        subject: "A pair of diamond drop earrings, hanging vertically, perfectly symmetrical, one slightly behind the other.",
        background: "Warm champagne / soft beige, seamless; second ivory-family image to break the dark run.",
        light: "Soft directional with a delicate sparkle on the pavé; precise, no starburst.",
        framing: "Pair on the vertical centre line, 25% empty space above, shadows soft.",
        purpose: "Tall tile — earrings category, warm editorial moment.",
        pos: "50% 40%",
      },
      {
        id: "pave",
        code: "REF-07",
        tone: "dark" as const,
        ratio: "3:2",
        px: "3000×2000",
        compact: { ratio: "4:3", px: "2000×1500", note: "Keep the full pavé row and the stone below it." },
        en: "Close-up of pavé-set diamonds and fine prongs on a platinum band.",
        tr: "Platin bir bandda pavé mıhlanmış pırlantaların ve ince tırnakların yakın çekimi.",
        subject: "Extreme macro of a pavé-set band: rows of tiny stones, prongs and beadwork razor-sharp, shallow depth of field.",
        background: "Black, behind the focal plane everything falls into soft champagne bokeh.",
        light: "Single directional source skimming across the band; every stone catches its own point.",
        framing: "The sharp row crosses the frame on a diagonal; focal plane on the centre-right.",
        purpose: "Craftsmanship detail inside the gallery — proof of finish quality.",
        pos: "55% 50%",
        cpos: "52% 50%",
      },
      {
        id: "emeraude",
        code: "REF-08",
        tone: "warm" as const,
        ratio: "1:1",
        px: "2400×2400",
        en: "An emerald and diamond pendant on warm stone.",
        tr: "Sıcak taş üzerinde zümrüt ve pırlanta bir kolye ucu.",
        subject: "An emerald pendant with diamond surround, resting upright; deep green with natural, tasteful inclusions.",
        background: "Warm stone / soft champagne, seamless.",
        light: "Soft directional, deep emerald colour, diamonds crisp; shadow subtle and grounded.",
        framing: "Pendant centred slightly low, chain trailing out upward. Pendant not cropped.",
        purpose: "Third colour accent (emerald) in the gallery.",
        pos: "50% 52%",
      },
    ]
  ).map((c) =>
    photo({
      id: `ref.${c.id}`,
      key: `references/${c.id}`,
      tone: c.tone,
      position: c.pos,
      compactPosition: c.cpos,
      alt: { en: c.en, tr: c.tr },
      spec: {
        code: c.code,
        ratio: c.ratio,
        px: c.px,
        compact: c.compact,
        subject: c.subject,
        background: c.background,
        light: c.light,
        framing: c.framing,
        purpose: c.purpose,
      },
    }),
  ),

  // Journey — chapters added after the first release (kept last so earlier
  // placeholder seeds do not shift).
  photo({
    id: "journey.consultation",
    key: "journey/consultation",
    tone: "dark",
    position: "50% 50%",
    alt: { en: "A private consultation table with a sketch and loose stones.", tr: "Çizim ve gevşek taşlarla özel görüşme masası." },
    spec: {
      code: "JOURNEY-02",
      ratio: "4:5",
      px: "864×1080",
      subject: "A consultation table: loose diamonds on a velvet tray, a ring sketch on cream paper, a loupe, two hands (tweezers and a fingertip); no faces.",
      background: "Dark warm walnut.",
      light: "One warm directional light camera-left.",
      framing: "Tray upper-middle, sketch lower-right; the overlay in StoryVisuals.tsx (ConsultationVisual) is drawn to these coordinates.",
      purpose: "Journey chapter 02 — idea & consultation.",
    },
  }),
  slot("journey.stone", "dark", "4:5. Extreme macro of a diamond under a loupe, tweezers entering frame. Dark ground.", "A diamond inspected under magnification.", "Büyüteç altında incelenen bir elmas.", "50% 50%"),

  // Leonardo da Vinci Cut — hero portrait. Rendered by components/leonardo/RenaissancePortrait.tsx,
  // which is art-directed (darkened, vignetted) in CSS — deliver the portrait at NORMAL brightness.
  // Until it is supplied the hero shows the geometry + diamond alone; nothing is faked.
  photo({
    id: "leonardo.portrait",
    key: "leonardo/portrait",
    tone: "dark",
    position: "50% 20%",
    compactPosition: "50% 16%",
    alt: {
      en: "A Renaissance portrait by Leonardo da Vinci, deep in shadow behind the diamond.",
      tr: "Elmasın ardında gölgeye gömülmüş, Leonardo da Vinci’ye ait bir Rönesans portresi.",
    },
    spec: {
      code: "LEO-01",
      ratio: "3:4 (portrait, uncropped painting)",
      px: "2400×3200 minimum",
      compact: { ratio: "3:4", px: "1600×2133", note: "Same crop is fine; the component re-frames it with object-position." },
      subject:
        "A public-domain Renaissance portrait by Leonardo da Vinci (e.g. a museum open-access scan — verify licence and credit line). Whole painting, no frame, no museum wall, no watermark.",
      background: "The painting itself; its dark ground is part of the composition.",
      light: "Neutral, evenly lit reproduction at normal brightness — the page darkens it.",
      framing: "Face in the upper third, hands / torso in the lower half; keep ≥ 8% margin around the painted area.",
      purpose: "Leonardo da Vinci Cut — cinematic hero background layer.",
    },
  }),
];

const bySlot = new Map(list.map((s) => [s.id, s]));

export function getImageSlot(id: string): ImageSlotConfig {
  const found = bySlot.get(id);
  if (!found) {
    // Fail loudly in development, degrade gracefully in production.
    if (process.env.NODE_ENV !== "production") {
      throw new Error(`Unknown image slot "${id}". Add it to data/images.ts.`);
    }
    return slot(id, "light", "Unknown slot", "", "");
  }
  return found;
}

export const imageSlots = list;
