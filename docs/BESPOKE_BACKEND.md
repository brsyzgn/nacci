# Bespoke request backend

`POST /api/bespoke` accepts a multipart request (`payload` JSON + up to 6 `images`).
Everything the route does is real and tested locally. What is **not** connected is
production infrastructure — and the route refuses to pretend otherwise.

## Status

| Concern | Development | Production |
| --- | --- | --- |
| Validation (zod, shared with the browser) | working | working |
| File checks: count, size, **magic-byte sniffing** (JPEG/PNG/WebP/HEIC/AVIF) | working | working |
| Server-generated storage keys `${requestId}/${uuid}.${ext}` (client names never used) | working | working |
| Honeypot field (`company`) + signed form token (min fill 4 s, max age 2 h, HMAC) | working | working — needs `FORM_SIGNING_SECRET` |
| Rate limit (2 / 2 min burst, 6 / hour per client) | in-memory | **replace** (see below) |
| Persistence | `.data/bespoke/requests.json` | **not connected → 503 `not_configured`** |
| Image storage | `.data/bespoke/uploads/` | **not connected → 503 `not_configured`** |
| Team notification | console log | Resend adapter written, **unverified against a live account** |

In production `getServices()` (`lib/bespoke/services.ts`) throws `NotConfiguredError`
until real adapters are registered. There is no silent fallback to disk.

## What must be connected before launch

1. **Database repository** — implement `RequestRepository` (`lib/bespoke/adapters/types.ts`).
   Persist the request and its image rows in one transaction.
2. **Private object storage** — implement `FileStorage` (S3 / R2 / Vercel Blob, *private*
   bucket). Serve images to staff via short-lived signed URLs only. Never expose the
   bucket publicly: these are clients' personal photos.
3. **Shared rate limiter** — the in-memory limiter is per-instance and resets on deploy.
   Use Upstash Redis / Vercel KV / Postgres behind the `RateLimiter` interface.
4. **Notifications** — set `RESEND_API_KEY`, `EMAIL_FROM`, `NOTIFY_EMAIL_TO`, and send a
   real test submission. (Any provider works behind the `Notifier` interface.)
5. **Secrets** — set `FORM_SIGNING_SECRET` to a long random value (`openssl rand -hex 32`).
6. **Optional hardening** — Cloudflare Turnstile / hCaptcha in front of the form; malware
   scanning of uploads; EXIF stripping (clients' photos may carry GPS data).
7. **Privacy** — the consent checkbox is recorded as `consentAt`. Have legal review the
   copy, retention period and the KVKK/GDPR pages (`/legal/*` are noindex placeholders).

Register adapters in the `NODE_ENV === "production"` branch of `getServices()`:

```ts
return {
  repository: new PrismaRequestRepository(prisma),
  storage: new S3FileStorage({ bucket: process.env.UPLOADS_BUCKET! }),
  notifier: buildNotifier(),
  rateLimiter: new UpstashRateLimiter(redis),
};
```

## Data model (DB-ready)

TypeScript types live in `types/bespoke.ts`. Equivalent Prisma schema:

```prisma
enum RequestStatus {
  new
  in_review
  contacted
  scheduled
  completed
  archived
}

model BespokeRequest {
  id                String        @id @default(uuid())
  reference         String        @unique            // "DL-XXXXXX", shown to the client
  firstName         String
  lastName          String
  email             String
  phone             String
  contactPreference String
  jewelryType       String
  description       String        @default("")
  metalPreference   String?
  stonePreference   String?
  stoneDetail       String?                          // e.g. "Round Brilliant" — from the hero gemstone showcase
  metalOptions      Json          @default("{}")     // { goldPurity: "18k" } — customer PREFERENCES, see below
  stoneOptions      Json          @default("{}")     // { cut: "round", carat: "1.00", diamondColor: "g-h", clarity: "vs" }
  coin              Json?                            // commemorative coin order — see "Commemorative coin" below
  budgetRange       String?
  appointmentDate   DateTime?
  appointmentTime   String?
  note              String?
  locale            String        @default("en")
  status            RequestStatus @default(new)
  consentAt         DateTime
  createdAt         DateTime      @default(now())
  updatedAt         DateTime      @updatedAt
  images            BespokeReferenceImage[]

  @@index([status, createdAt])
  @@index([email])
}

model BespokeReferenceImage {
  id           String         @id @default(uuid())
  requestId    String
  request      BespokeRequest @relation(fields: [requestId], references: [id], onDelete: Cascade)
  imageUrl     String                                // storage key, NOT a public URL
  contentType  String
  sizeBytes    Int
  originalName String?
  createdAt    DateTime       @default(now())

  @@index([requestId])
}
```

## Materials and stones configurator (step 04)

`lib/bespoke/configurator.ts` is the single source of truth for what the form offers — ids only,
no copy (labels live in `content/{en,tr}.ts` under `request.preferences`). The browser renders it and
`app/api/bespoke/route.ts` re-validates it (`optionsAreValid` in `lib/bespoke/schema.ts`), so the two
cannot drift. Adding a metal, a stone, a cut or a field is a data change in that file plus its labels.

* `metalPreference` now also accepts `silver`. Gold (`yellow-gold` / `white-gold` / `rose-gold`) offers
  `goldPurity` 14k / 18k / 21k; platinum offers `platinumPurity`; silver offers `silverFineness`.
* Every value in `metalOptions` / `stoneOptions` is a **customer preference**, never a statement of stock,
  certification or availability. The notification e-mail says so explicitly. Unknown keys / values are rejected.
* Changing the metal or the stone prunes answers that no longer apply (`pruneOptions`).

**Needs business confirmation before launch** (flagged `pending: true` in the config; the UI shows them
as a plain preference and nothing claims availability):

| Value | Where | Question |
| --- | --- | --- |
| `pt950` | platinum purity | Is Pt950 the standard the maison works in? Add/remove other grades. |
| `925` | silver fineness | Does the maison produce in 925 sterling? |
| `leonardo` | diamond cut | Is the Leonardo Da Vinci Cut requestable on a bespoke order? The glyph is an emblem, not the cut's geometry. |
| carat / colour / clarity / size ranges | all stones | Confirm the ranges the atelier wants to hear about. |

## Commemorative coin ("Hatıra Para")

Choosing `commemorative-coin` in step 01 reorders the steps: type → coin configurator
(`components/forms/coin/`: size with the order quantity → metal → surface treatments / accessories → box) →
inspiration upload → idea → quote request (the last step becomes a quote request). The idea / image rule
(`ideaOrImageError`) applies to the coin like to every other piece. The selection is validated by `coinSchema` in
`lib/bespoke/schema.ts`; the stored `coin` is a `CoinOrder`: the selection plus the `pricing` the **server**
calculated (`CoinQuote` in `lib/bespoke/coin-pricing.ts`) — client prices are never trusted or stored.

* `lib/bespoke/coin-pricing.ts` is the single source of the money figures. Per diameter: the total die
  (kalıp) fee (EUR) and the unit product price (TRY), plus an empty `quantityPricingTiers` list.
  **Unit die fee = total die fee ÷ quantity; total product = unit product × quantity; the die fee is never
  multiplied by the quantity.** Amounts are integer minor units in their own currency and only rounded when
  displayed; totals are one figure per currency (EUR and TRY are never converted or added).
* `quantityPricingTiers` is where volume prices would go once the atelier supplies them (highest matching
  `minQuantity`, optionally per metal). It is empty on purpose — no discount is applied that is not in verified data.
* `lib/bespoke/coin.ts` holds the physical figures (diameter / thickness / metal weight per size) and the
  box surcharge (TRY, not multiplied by the quantity).
* **Surface-treatment and accessory prices do not exist in the project and are never invented.** The summary
  shows them as "quoted"; the order total therefore reads "excluding finishes, accessories and box".
* Tests: `npm test` (`scripts/test-coin-pricing.mjs`, Node's built-in runner).

**Needs business confirmation:** weights are read as grams *per piece*; the die fee is read as a total in EUR
and the unit price as TRY exactly as supplied; the box surcharge is not part of the order total; quantity is
limited to whole pieces from 1 to 100.000.

## Admin-ready content

Editorial content is read through `lib/content.ts` (`getReferences`, `getLeonardoContent`).
Today it returns typed files from `data/`. To move to a CMS or an admin
panel, change those functions — components do not need to change.

## Testing locally

```bash
npm run dev
# fetch a token, then POST (wait ≥ 4 s after the token — that is the minimum fill time)
curl -s localhost:3000/api/bespoke
```

Expected responses: `201 {ok:true, reference}`, `415 invalid_file`, `422 validation`,
`429 rate_limited`, `503 not_configured` (production build without adapters).
