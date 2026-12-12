/**
 * Site-wide, non-translatable facts. Anything marked `null` is NOT yet
 * supplied by the client and must not be invented.
 */
export const site = {
  name: "Diamond&Luxury",
  wordmark: "DIAMOND&LUXURY",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? null,
  // PLACEHOLDERS — to be supplied and verified by the maison.
  contact: {
    email: null as string | null,
    phone: null as string | null,
    whatsapp: null as string | null,
    address: null as string | null,
  },
  showImageBriefs: process.env.NEXT_PUBLIC_SHOW_IMAGE_BRIEFS === "true",
} as const;
