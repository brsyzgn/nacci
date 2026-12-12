import type { ReferenceItem } from "@/types/content";

type Orientation = ReferenceItem["layout"]["aspect"];

/**
 * Frame ratios per orientation. These MUST match the master ratios in
 * data/images.ts (`spec.ratio` for lg+, `spec.compact.ratio` below lg) so a
 * photograph is never cropped by the layout — only composed by the art
 * director.
 */
export const frameAspect: Record<Orientation, string> = {
  portrait: "aspect-[4/5]",
  tall: "aspect-[3/4] lg:aspect-[2/3]",
  landscape: "aspect-[4/3] lg:aspect-[3/2]",
  square: "aspect-square",
};

/** Fixed desktop ratios (lightbox, detail pages) — one ratio on every viewport. */
export const fixedAspect: Record<Orientation, string> = {
  portrait: "aspect-[4/5]",
  tall: "aspect-[2/3]",
  landscape: "aspect-[3/2]",
  square: "aspect-square",
};
