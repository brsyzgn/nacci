# DIAMOND&LUXURY

Bespoke high-jewelry website. Next.js (App Router, Cache Components), strict TypeScript,
Tailwind CSS v4, Framer Motion. Locales: `/en` (reviewed) and `/tr` (**draft**).

```bash
npm install
cp .env.example .env.local   # set FORM_SIGNING_SECRET at minimum
npm run dev
```

The bespoke request form works in development (local-disk storage in `.data/`).
A production build deliberately answers `503 not_configured` until a real database and
object storage are connected — see [`docs/BESPOKE_BACKEND.md`](docs/BESPOKE_BACKEND.md).

## Content the maison must supply

Nothing below has been invented. Each item is a marked placeholder in the UI.

- **Photography / film** — every image is a named slot in `data/images.ts` (set
  `NEXT_PUBLIC_SHOW_IMAGE_BRIEFS=1` to see slot ids and briefs on the page). Until a
  `src` is given, a generated facet field is shown.
- **Leonardo da Vinci Cut** — `data/leonardo.ts`: origin, geometry, light performance,
  craftsmanship, signature characteristics (all `body: null`, `verified: false`). The
  diamond anatomy diagram is generic and says so; replace it with verified artwork.
- **References** — `data/references.ts` (placeholders, no client names).
- **Contact details** — `lib/site.ts` (address, phone, email, Instagram).
- **Legal pages** — `/legal/*` are noindex placeholders; needs counsel.
- **Turkish copy** — `content/tr.ts` is a full draft. `localeStatus.tr` in `lib/i18n.ts`
  keeps it `noindex` and out of the sitemap until set to `"reviewed"`.

## Structure

```
app/[lang]/…      pages (home, bespoke, collections, leonardo-da-vinci-cut, references, contact, legal)
app/api/bespoke   request endpoint
components/       layout · home · bespoke · forms · leonardo · references · ui
content/          en.ts (source of truth) · tr.ts (draft)
data/             images, navigation, references, leonardo, maison
lib/              i18n, seo, site, content facade, bespoke/ (schema, antispam, adapters)
types/            BespokeRequest, BespokeReferenceImage, content types
```
