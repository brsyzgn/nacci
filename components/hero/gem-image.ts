import { getImageProps } from "next/image";

/** Detail-card artwork: shown at most ~500 px wide (panel) → a 1536 px master is 3× Retina. */
export const DETAIL_IMAGE = { width: 1536, height: 1536, quality: 90, sizes: "(min-width: 1100px) 500px, 70vw" } as const;

const warmed = new Set<string>();

/**
 * Warm the browser cache for a stone's large detail image — called on hover /
 * focus intent and on open, never up-front (15 × a 1536 px master would be a
 * heavy hero). Uses the same srcset the card's <Image> will use, so the browser
 * picks (and caches) the exact candidate it will later need.
 */
export function prefetchDetailImage(src: string | null) {
  if (!src || typeof window === "undefined" || warmed.has(src)) return;
  warmed.add(src);
  const { props } = getImageProps({ src, alt: "", ...DETAIL_IMAGE });
  const img = new window.Image();
  img.sizes = props.sizes ?? "";
  if (props.srcSet) img.srcset = props.srcSet;
  img.src = props.src;
}
