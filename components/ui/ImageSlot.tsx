import Image, { getImageProps } from "next/image";
import clsx from "clsx";
import { getImageSlot, type ImageSlotConfig } from "@/data/images";
import type { Locale } from "@/lib/i18n";
import { site } from "@/lib/site";
import { FacetField } from "./FacetField";

interface ImageSlotProps {
  slot: string;
  locale: Locale;
  /** `sizes` attribute — always set for responsive loading. */
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** Animate the placeholder glints (use sparingly — hero / cinematic). */
  animated?: boolean;
  /** Extra classes on the <img>, e.g. slow scale transitions. */
  imageClassName?: string;
  /** Show the art-direction brief on placeholders (also gated by env). */
  showBrief?: boolean;
  /** Overrides the slot's default crop focus (CSS object-position). */
  objectPosition?: string;
  /**
   * When to fetch. Omit to keep Next's default (lazy, unless `priority`).
   * Do not combine with `priority` — preload and loading are mutually exclusive.
   */
  loading?: "eager" | "lazy";
  /** Hint for the browser. Ignored when `priority` inserts a preload. */
  fetchPriority?: "high" | "low" | "auto";
  /**
   * Use the slot's dedicated < lg crop and compact focal point. Disable where
   * the frame keeps the desktop ratio on every viewport (e.g. the lightbox).
   */
  compact?: boolean;
}

/** Below this width the frame ratio changes, so the compact crop applies. */
const COMPACT_QUERY = "(max-width: 1023px)";

/** Quiet tonal plates for slots whose master photograph has not arrived yet. */
const plateBackground: Record<ImageSlotConfig["tone"], string> = {
  dark: "radial-gradient(ellipse 80% 70% at 62% 36%, #1b1712 0%, #0d0b09 52%, #050505 100%)",
  light: "radial-gradient(ellipse 80% 70% at 40% 34%, #faf6ee 0%, #ece5d6 60%, #ddd4c0 100%)",
  warm: "radial-gradient(ellipse 80% 70% at 42% 34%, #f1e7d2 0%, #ddcfb2 58%, #c8b793 100%)",
};

/**
 * Renders a photograph from a named slot (data/images.ts), with art-directed
 * crops: a separate < lg source (<picture>), per-breakpoint focal points and a
 * quality setting. Empty slots render a quiet tonal plate (References / Maison)
 * or the legacy facet field — never an attempt to fake photography.
 * The component fills its parent: give the parent `relative` + an aspect ratio.
 */
export function ImageSlot({
  slot,
  locale,
  sizes = "100vw",
  priority = false,
  className,
  animated = false,
  imageClassName,
  showBrief = true,
  objectPosition,
  compact = true,
  loading,
  fetchPriority,
}: ImageSlotProps) {
  const cfg = getImageSlot(slot);
  const alt = cfg.alt[locale];

  if (cfg.src) {
    const position = objectPosition ?? cfg.position;
    const compactPosition = compact ? (objectPosition ?? cfg.compactPosition ?? cfg.position) : position;
    const classes = clsx(
      "object-cover [object-position:var(--pos-c)] lg:[object-position:var(--pos)]",
      imageClassName,
      className,
    );
    const style = { "--pos": position, "--pos-c": compactPosition } as React.CSSProperties;
    const quality = cfg.quality ?? 85;

    if (compact && cfg.compactSrc) {
      const base = { alt, fill: true, sizes, quality, className: classes, style };
      const { props: compactProps } = getImageProps({ ...base, src: cfg.compactSrc });
      const { props } = getImageProps({
        ...base,
        src: cfg.src,
        ...(priority ? { loading: "eager" as const, fetchPriority: "high" as const } : {}),
      });
      return (
        <picture>
          <source media={COMPACT_QUERY} srcSet={compactProps.srcSet} sizes={sizes} />
          <img {...props} alt={alt} />
        </picture>
      );
    }

    return (
      <Image
        src={cfg.src}
        alt={alt}
        fill
        sizes={sizes}
        quality={quality}
        className={classes}
        style={style}
        {...(priority
          ? { preload: true as const }
          : {
              ...(loading ? { loading } : {}),
              ...(fetchPriority ? { fetchPriority } : {}),
            })}
      />
    );
  }

  if (cfg.placeholder === "plate") {
    const dark = cfg.tone === "dark";
    return (
      <div
        role="img"
        aria-label={alt}
        data-slot={cfg.id}
        className={clsx("absolute inset-0 overflow-hidden", className)}
        style={{ background: plateBackground[cfg.tone] }}
      >
        {site.showImageBriefs && showBrief && cfg.spec ? (
          <p
            className={clsx(
              "label-caps pointer-events-none absolute inset-x-4 bottom-4 text-[0.55rem] leading-relaxed tracking-[0.16em] opacity-70",
              dark ? "text-pearl" : "text-ink",
            )}
          >
            {cfg.spec.code} · {cfg.spec.ratio} · {cfg.spec.px}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className={clsx("absolute inset-0 overflow-hidden", className)}
      data-slot={cfg.id}
    >
      <FacetField
        seed={cfg.seed}
        tone={cfg.tone}
        animated={animated}
        className={clsx("h-full w-full", imageClassName)}
      />
      {site.showImageBriefs && showBrief ? (
        <p
          className={clsx(
            "label-caps pointer-events-none absolute bottom-3 left-3 right-3 text-[0.55rem] leading-relaxed tracking-[0.16em] opacity-60",
            cfg.tone === "dark" ? "text-pearl" : "text-ink",
          )}
        >
          <span className="opacity-70">Slot · {cfg.id}</span>
        </p>
      ) : null}
    </div>
  );
}
