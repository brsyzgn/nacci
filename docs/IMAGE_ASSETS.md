# Diamond&Luxury — Master image plan (References + Maison)

One campaign, one photographer. Every image below is shot / generated with the
**same campaign style**, so the site reads as a single commissioned shoot.

Per-slot production detail (background, light, framing, purpose) lives in
`data/images.ts` (`spec` on every slot). Set
`NEXT_PUBLIC_SHOW_IMAGE_BRIEFS=true` to see each slot's code, ratio and pixels
on the empty plates in the browser.

## Campaign style (applies to ALL images)

- **Camera / lens look:** medium-format, 100–120 mm macro, f/8–f/11, focus-stacked; razor-sharp
  gemstone and metal, soft natural falloff in the background. No heavy bokeh blobs.
- **Light:** controlled studio — one large strip softbox camera-left ~45° as key, a tiny specular
  kicker from upper right, black flags. Soft directional highlights, precise reflections, subtle shadows.
- **Colour temperature:** neutral-warm, ~5200 K. Platinum / white gold stays neutral-cool silver —
  never yellow, never blue.
- **Blacks:** deep warm black `#050505`–`#090909`, never crushed to pure `#000`, no banding, no vignette halo.
- **Ivory / champagne grounds:** `#f4efe6` → `#d8c8a4`, seamless, no texture, no props.
- **Gemstones:** realistic fire — controlled, white-dominant, **no rainbow starbursts**, no CGI glow.
  Coloured stones (ruby, sapphire, emerald) have natural body colour and restrained reflections.
- **Grade:** one grade for the whole set — slightly warm shadows, restrained contrast, no HDR, no
  heavy retouch plastic look.
- **Atelier images (MAISON-\*):** dark cinematic atelier, one carefully placed light source, deep
  shadows. Hands / tools / stone only — **no faces**. Palette: black, ivory, champagne, platinum,
  warm grey. No orange factory light, no industrial blue, no bright workshop.
- **Never in frame:** text, logos, watermarks, brand marks, flowers, fabric (unless specified),
  decorative props, visible faces.
- **Legal:** do not reference or imitate any competitor's campaign photography. Own / licensed /
  original custom-generated imagery only.

## Delivery

- Format: JPG, sRGB, quality ~92–95 (Next.js generates AVIF/WebP at q85 per device).
- Never upscale. If the generator maxes out below the target, deliver the largest true size
  (and keep the ratio exact).
- Place in `public/images/<key>.jpg`, e.g. `public/images/references/celeste.jpg`.
- Where a **compact** crop is listed, also deliver `<key>-compact.jpg` — a re-composed crop,
  not a resize. It is served below 1024 px viewports through `<picture>`.
- After delivery, uncomment / add the key in the `supplied` set at the top of `data/images.ts`,
  then adjust `position` / `compactPosition` (object-position) so the gemstone is safe.

## REFERENCES — finished pieces (8)

| Code | File key | Desktop master | Compact crop (< lg) | Ground | Piece |
| --- | --- | --- | --- | --- | --- |
| REF-01 | `references/celeste` | 2:3 · 2400×3600 | 3:4 · 1800×2400 | Black | **Celeste** — oval diamond solitaire, extreme macro. THE hero. |
| REF-02 | `references/eclat` | 1:1 · 2400×2400 | — | Warm ivory | **Éclat** — emerald-cut diamond ring, architectural. |
| REF-03 | `references/aurore` | 3:2 · 3000×2000 | 4:3 · 2000×1500 | Warm black | **Aurore** — diamond necklace, negative space left. |
| REF-04 | `references/rubis` | 4:5 · 2400×3000 | — | Burgundy-black | **Rubis** — ruby + diamond ring, restrained red. |
| REF-05 | `references/saphir` | 4:5 · 2400×3000 | — | Black | **Saphir** — sapphire ring, royal-blue only in the stone. |
| REF-06 | `references/rosee` | 2:3 · 2400×3600 | 3:4 · 1800×2400 | Champagne | **Rosée** — diamond drop earrings, symmetrical. |
| REF-07 | `references/pave` | 3:2 · 3000×2000 | 4:3 · 2000×1500 | Black / champagne bokeh | **Pavé** — setting detail, prongs and pavé macro. |
| REF-08 | `references/emeraude` | 1:1 · 2400×2400 | — | Warm stone | **Émeraude** — emerald + diamond pendant. |

Rhythm in the gallery: dark hero → ivory counterpoint → dark necklace → red → blue → champagne →
craft macro → warm green. The home teaser uses REF-01, REF-02, REF-04.

## MAISON — the story behind the work (9)

| Code | File key | Desktop master | Compact crop (< lg) | Ground | Subject |
| --- | --- | --- | --- | --- | --- |
| MAISON-01 | `maison/maison-01-loupe` | 3:4 · 2400×3200 | — | Dark atelier | Hands, loupe, diamond in tweezers (Maison section hero). |
| MAISON-03 | `maison/maison-03-sketch` | 4:3 · 2800×2100 | 4:5 · 1800×2250 | Ivory paper | Hand sketching a ring in graphite. |
| MAISON-04 | `maison/maison-04-inspection` | 4:3 · 2800×2100 | 4:5 · 1800×2250 | Black | Diamond under a loupe, extreme macro. |
| MAISON-05 | `maison/maison-05-selection` | 4:3 · 2800×2100 | 4:5 · 1800×2250 | Black slate | Tweezers lifting one stone from loose diamonds. |
| MAISON-06 | `maison/maison-06-cad` | 4:3 · 2800×2100 | 4:5 · 1800×2250 | Dark studio | Ring model on screen, hand on stylus, no face. |
| MAISON-07 | `maison/maison-07-setting` | 4:3 · 2800×2100 | 4:5 · 1800×2250 | Black | Prong closing over a diamond, macro. |
| MAISON-08 | `maison/maison-08-polishing` | 4:3 · 2800×2100 | 4:5 · 1800×2250 | Warm dark grey | Platinum band on a polishing wheel, mirror finish. |
| MAISON-09 | `maison/maison-09-finished` | 4:3 · 2800×2100 | 4:5 · 1800×2250 | Black | Finished ring at final inspection under one light. |

MAISON-03…09 are the seven chapters of the horizontal "Ustalık" film strip (4:3 on desktop,
4:5 snap-carousel on mobile). They must be a different set of pieces from the References, so the
two pages complement rather than repeat each other.

## INTRO — bespoke introduction (7)

`intro/<kind>` (engagement, wedding, diamond, necklace, bracelet, earrings, original) · 4:5 ·
delivered at 864×1080 (AI-generated in the campaign style above; replace with 2400×3000 masters
under the same file names when real photography exists). Shown as the sticky desktop stage and the
56 px mobile thumbnail in the "Mücevherinizin nasıl var olmasını istersiniz?" list.

## CONTACT — İletişim (2)

Both slots currently reuse delivered Maison images (`data/images.ts`, ids `contact.hero` and `contact.atelier`).
They are 1152×864 / 691×864 files, so the hero is capped at ~42vw and **must be replaced for retina quality**:

| Code | Slot | Now uses | Master needed | Subject |
| --- | --- | --- | --- | --- |
| CONTACT-01 | `contact.hero` | `maison/maison-04-inspection` | 1:1 · 2400×2400 + 4:5 · 1800×2250 | Extreme macro: ONE round brilliant held in precision tweezers, deep warm black, one directional light, diamond right of centre, negative space left. No hands/faces needed. |
| CONTACT-02 | `contact.atelier` | `maison/maison-03-sketch` | 4:5 · 2000×2500 | A hand sketching a ring in graphite on ivory paper, dark bench, sketch lower right. |

To switch: add the new key under `public/images/contact/`, add it to `supplied`, and change the `key` of the slot.

## LEONARDO DA VINCI CUT — signature hero (assets still required)

The hero (`components/leonardo/LeonardoHero.tsx`) is fully built. Two assets are **not yet in the project**
and are reported here instead of being faked:

| Code | Slot / file | Status | What is needed |
| --- | --- | --- | --- |
| LEO-01 | `leonardo.portrait` → `public/images/leonardo/portrait.jpg` | **EMPTY** (slot wired, hero runs without it) | A **public-domain Leonardo da Vinci portrait**, whole painting, 3:4, **≥ 2400×3200**, neutral and evenly lit at *normal* brightness (the page darkens, desaturates and vignettes it in CSS — see `.leo-portrait-img` / `.leo-portrait-frame` in `app/globals.css`). Use a museum open-access / Wikimedia Commons scan; verify the licence and keep the credit line. To go live: drop the file in, then uncomment `"leonardo/portrait"` in the `supplied` set of `data/images.ts`. |
| LEO-02 | Central diamond model — `components/leonardo/diamond/leonardo-cut.ts` | Pentagonal Leonardo cut in place (46 exact planar facets) | The hero stone is a regular-pentagon girdle with trimmed corners, a pentagonal table at 1/φ of the girdle, 5 bezels / 5 stars / 5 upper-girdle facets, and a 15-main pinwheel pavilion with 5 lower-girdle facets, built by half-space intersection (planar and convex by construction). The proportions are the cutter's design, **not** a maison-verified spec: if the maison supplies verified angles and proportions, edit `LEONARDO` (pitches, offsets, heights) — the renderer only needs positions, normals and one plane per facet. `geometry.ts` (`buildBrilliant`) remains for the story diagram. |
| LEO-03 | `public/images/gems/leonardo-cut-master.webp` | 2048×2048 RGBA | No longer used on the page — the Leonardo hero now plays the supplied stone video (LEO-05). Safe to delete. |
| LEO-04 | `public/images/gems/leonardo-da-vinci-cut.webp` + `-master.webp` (816×816) | RGBA, one frame of the supplied stone video (`jewelry4d davinci cut diamond video2.mp4`), native resolution, circular alpha, 8 % padding | The Leonardo cut as a hero-orbit stone (id `leonardo-da-vinci-cut` in `data/gemstones.ts`, replacing the small oval twin; also on the tablet and mobile rings). |
| LEO-05 | `public/videos/leonardo-da-vinci-cut.mp4` + `public/images/gems/leonardo-diamond-poster.webp` | 720×720, 151 frames @ 30 fps (~5 s), all-intra (every 3rd frame a keyframe), no audio (~2.3 MB) | The stone on the Leonardo page hero and the home-page exhibit (`components/leonardo/StoneVideo.tsx`). Cut from the largest stone of the supplied clip at constant size. It never plays or loops — the cursor (or a slow idle breath) picks the frame, so there is no seam and the stone always rests on frame 0. The poster is that same frame 0 and the reduced-motion / error fallback. |

**Commemorative coin configurator (Hatıra Para)** — the rows of turning coins and boxes are painted by `components/forms/configurator/stage/coin-engine.ts` (same studio as the metal bands). Their static stills — loading state and no-WebGL fallback — are `public/images/coin/{size|metal|finish|acc|box}-<id>.webp` (14 files, 640×640 RGBA), rendered from the same shaders. Re-render them if `coin-engine.ts` or `components/forms/coin/visuals.ts` changes: in development each engine registers on `globalThis.__coinStages` (`snapshot(tile, angle, size, scale)`) and the tile definitions on `globalThis.__coinTiles`; the stills were captured at scale 1.4. Both coin faces (obverse brilliant, reverse laurel wreath and star) are stand-ins (`components/forms/coin/emblem.ts`) until the customer's own design is supplied.

Rendering notes: no 3D library is used (raw WebGL2, a few kB, lazy-loaded). Light is traced inside the stone against its real facet
planes (Snell refraction, n≈2.42, total internal reflection, Fresnel, ±0.6 % dispersion) and the studio environment is procedural, so there are no HDR/env-map downloads.

## BESPOKE STEP 04 — material and gemstone selectors

Both rows are painted by one shared WebGL2 canvas each (`components/forms/configurator/stage/`), behind real
`<button>`s. Static posters are the fallback (no WebGL, reduced load, failed context).

| Asset | Status | Notes |
| --- | --- | --- |
| `public/images/materials/ring-{yellow-gold,white-gold,rose-gold,platinum,silver}.webp` | **Generated** (640 px, transparent) | Stills of the live band, exported with the dev hook `__ringStage.snapshot(index, angle, size)`. Regenerate them if the band geometry or metal constants in `stage/visuals.ts` change. |
| Gemstone selectors | Reuse `public/images/gems/<id>-master.webp` | Same masters as the homepage showcase — one visual system. |

**Honest limit.** The gem masters are single-viewpoint photographs. The selector turns each one on a tilted
table with fixed world-space light, so reflections and the brightest facets travel across the stone — but the
facet pattern itself cannot change. A genuine facet-by-facet turntable needs, per stone, either a 36–72 frame
turntable render or a 3D model like the Leonardo stone (`LEO-02`); `stage/gem-engine.ts` would then sample the
frame for the current angle instead of precessing a single photograph.

## Slots that are NOT part of this brief (still facet placeholders)

`hero.macro`, `journey.*`, `final.cta`, `collection.*` — they keep the
existing placeholder behaviour. They should be briefed in the same campaign style next; the same
`photo()` helper in `data/images.ts` applies.
