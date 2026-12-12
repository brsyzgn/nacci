import type {
  CONTACT_PREFERENCES,
  JEWELRY_TYPES,
  METALS,
  REQUEST_STATUSES,
  STONES,
  TIME_SLOTS,
} from "@/lib/bespoke/constants";
import type { CoinOrder } from "@/lib/bespoke/coin";

export type JewelryType = (typeof JEWELRY_TYPES)[number];
export type Metal = (typeof METALS)[number];
export type Stone = (typeof STONES)[number];
export type ContactPreference = (typeof CONTACT_PREFERENCES)[number];
export type TimeSlot = (typeof TIME_SLOTS)[number];
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/** Persisted bespoke request. Maps 1:1 to the `BespokeRequest` table (see docs/BESPOKE_BACKEND.md). */
export interface BespokeRequest {
  id: string;
  /** Human-friendly reference shown to the client, e.g. "DL-7K3M9Q". */
  reference: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jewelryType: JewelryType;
  description: string;
  metalPreference: Metal | null;
  stonePreference: Stone | null;
  /** Specific stone the client picked in the hero showcase (display text, e.g. "Round Brilliant"). General category only — not a stock item. */
  stoneDetail: string | null;
  /** Metal sub-choices as `{ fieldId: optionId }`, e.g. `{ goldPurity: "18k" }`. Preferences, not stock. See `lib/bespoke/configurator.ts`. */
  metalOptions: Record<string, string>;
  /** Gemstone sub-choices as `{ fieldId: optionId }`, e.g. `{ cut: "round", carat: "1.00" }`. Preferences, not stock. */
  stoneOptions: Record<string, string>;
  /** Commemorative-coin ("Hatıra Para") order — set only when `jewelryType` is `commemorative-coin`. The selection plus its calculated prices (`pricing`, see `lib/bespoke/coin-pricing.ts`). */
  coin: CoinOrder | null;
  budgetRange: string | null;
  contactPreference: ContactPreference;
  appointmentDate: string | null; // YYYY-MM-DD
  appointmentTime: TimeSlot | null;
  note: string | null;
  /** Locale the client used — so the team replies in the right language. */
  locale: string;
  /** Consent to be contacted + notice acknowledgement (KVKK), with timestamp. */
  consentAt: string;
  status: RequestStatus;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

/** Persisted reference image. Maps 1:1 to the `BespokeReferenceImage` table. */
export interface BespokeReferenceImage {
  id: string;
  requestId: string;
  /** Storage key / URL. Keep the bucket PRIVATE and serve through signed URLs. */
  imageUrl: string;
  contentType: string;
  sizeBytes: number;
  /** Sanitised original filename — metadata only, never used in a path. */
  originalName: string | null;
  createdAt: string; // ISO
}
