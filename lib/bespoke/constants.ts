export const JEWELRY_TYPES = [
  "ring",
  "engagement-ring",
  "wedding-band",
  "necklace",
  "bracelet",
  "earrings",
  "gemstone",
  "commemorative-coin",
  "bespoke-design",
  "other",
] as const;

export const METALS = ["yellow-gold", "white-gold", "rose-gold", "platinum", "silver"] as const;
export const STONES = ["diamond", "colored-diamond", "emerald", "ruby", "sapphire", "other"] as const;
export const CONTACT_PREFERENCES = ["phone", "whatsapp", "email", "in-person", "online"] as const;
export const TIME_SLOTS = ["morning", "afternoon", "evening", "flexible"] as const;
export const REQUEST_STATUSES = ["new", "in_review", "contacted", "scheduled", "completed", "archived"] as const;

export const LIMITS = {
  maxFiles: 6,
  maxFileBytes: 10 * 1024 * 1024,
  maxTotalBytes: 30 * 1024 * 1024,
  maxDescription: 4000,
  minDescription: 10,
  /** Multipart overhead allowance on top of maxTotalBytes. */
  bodyOverheadBytes: 1024 * 1024,
  /** Reject submissions faster than a human could complete the form. */
  minFillMs: 4_000,
  maxTokenAgeMs: 2 * 60 * 60 * 1000,
} as const;

/** Accepted upload formats. Verified server-side by magic bytes, never by extension or client MIME. */
export const ACCEPTED_IMAGE_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/avif",
] as const;

export const ACCEPTED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".avif"] as const;
