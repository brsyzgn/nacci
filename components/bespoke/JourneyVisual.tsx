"use client";

import { useRef } from "react";
import { m, useInView, useReducedMotion } from "framer-motion";
import { getImageSlot } from "@/data/images";
import type { Locale } from "@/lib/i18n";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { RingDrawing } from "./RingDrawing";
import { CadVisual, ConsultationVisual, FinishedVisual, ReferenceVisual, SettingVisual, SketchVisual } from "./StoryVisuals";

/**
 * What each visual shows. The first six map 1:1 to the journey chapters;
 * `sketch` and `cad` are used on their own by the transformation strip.
 */
export type VisualKind =
  | "inspiration"
  | "consultation"
  | "design"
  | "stone"
  | "craft"
  | "reveal"
  | "sketch"
  | "cad";

const slotFor: Record<Exclude<VisualKind, "design">, string> = {
  inspiration: "journey.inspiration",
  consultation: "journey.consultation",
  stone: "journey.stone",
  craft: "journey.setting",
  reveal: "journey.finished",
  sketch: "journey.sketch",
  cad: "journey.cad",
};

const WIPE_DELAY = 3.2;
const WIPE_DURATION = 2.2;
const WIPE_EASE = [0.65, 0, 0.2, 1] as const;

/** One half of the design chapter: a supplied image if present, else a vector drawing. */
function SketchOrCad({
  kind,
  locale,
  active,
  sizes,
  slot,
  objectPosition,
}: {
  kind: "sketch" | "cad";
  locale: Locale;
  active?: boolean;
  sizes: string;
  slot?: string;
  objectPosition?: string;
}) {
  const slotId = slot ?? slotFor[kind];
  if (getImageSlot(slotId).src) return <ImageSlot slot={slotId} locale={locale} sizes={sizes} objectPosition={objectPosition} />;
  return <RingDrawing variant={kind} active={active} className="absolute inset-0 h-full w-full" />;
}

/**
 * "Hand sketch transitioning into CAD": the sketch draws itself, then a
 * champagne line wipes across and reveals the CAD wireframe of the same piece.
 */
function DesignVisual({ locale, active, sizes }: { locale: Locale; active?: boolean; sizes: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-15% 0px -15% 0px" });
  const reduce = useReducedMotion();
  const on = active ?? inView;

  return (
    <div ref={ref} className="absolute inset-0">
      <SketchOrCad kind="sketch" locale={locale} active={active} sizes={sizes} />

      <m.div
        className="absolute inset-0"
        initial={false}
        animate={{
          clipPath: reduce
            ? "inset(0% 0% 0% 50%)"
            : on
              ? "inset(0% 0% 0% 0%)"
              : "inset(0% 100% 0% 0%)",
        }}
        transition={reduce ? { duration: 0 } : on ? { duration: WIPE_DURATION, delay: WIPE_DELAY, ease: WIPE_EASE } : { duration: 0.4 }}
      >
        <SketchOrCad kind="cad" locale={locale} active={on} sizes={sizes} />
      </m.div>

      {/* The wipe edge */}
      <m.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 z-10 w-px bg-champagne-soft/80"
        initial={false}
        animate={{
          left: reduce ? "50%" : on ? "100%" : "0%",
          opacity: reduce ? 0.6 : on ? [0, 1, 1, 0] : 0,
        }}
        transition={
          reduce
            ? { duration: 0 }
            : on
              ? { duration: WIPE_DURATION, delay: WIPE_DELAY, ease: WIPE_EASE, opacity: { duration: WIPE_DURATION, delay: WIPE_DELAY, times: [0, 0.08, 0.92, 1] } }
              : { duration: 0.4 }
        }
      />
    </div>
  );
}

/**
 * Visual for one journey chapter. Design, sketch and CAD fall back to vector
 * drawings until real imagery is supplied for their slots.
 */
export function JourneyVisual({
  kind,
  locale,
  active,
  sizes,
  slot,
  objectPosition,
}: {
  kind: VisualKind;
  locale: Locale;
  active?: boolean;
  sizes: string;
  /** Overrides the default slot for this kind (used by the process steps). */
  slot?: string;
  objectPosition?: string;
}) {
  if (kind === "design") return <DesignVisual locale={locale} active={active} sizes={sizes} />;
  const ownSlot = !slot || slot === slotFor[kind as Exclude<VisualKind, "design">];
  if (ownSlot && kind === "sketch" && getImageSlot("journey.sketch").src) {
    return <SketchVisual locale={locale} active={active} sizes={sizes} />;
  }
  if (ownSlot && kind === "cad" && getImageSlot("journey.cad").src) {
    return <CadVisual locale={locale} active={active} sizes={sizes} />;
  }
  if (ownSlot && kind === "consultation" && getImageSlot("journey.consultation").src) {
    return <ConsultationVisual locale={locale} active={active} sizes={sizes} />;
  }
  if (kind === "sketch" || kind === "cad") {
    return <SketchOrCad kind={kind} locale={locale} active={active} sizes={sizes} slot={slot} objectPosition={objectPosition} />;
  }
  // The reference, the bench and the finished piece carry the story's drawing
  // language as an animated overlay — only on their own slots, where the overlay
  // was measured. (Frames are 4:5 like the masters, so a crop focus changes nothing.)
  const own = !slot || slot === slotFor[kind as Exclude<VisualKind, "design">];
  if (own && kind === "inspiration" && getImageSlot("journey.inspiration").src) {
    return <ReferenceVisual locale={locale} active={active} sizes={sizes} />;
  }
  if (own && kind === "craft" && getImageSlot("journey.setting").src) {
    return <SettingVisual locale={locale} active={active} sizes={sizes} />;
  }
  if (own && kind === "reveal" && getImageSlot("journey.finished").src) {
    return <FinishedVisual locale={locale} active={active} sizes={sizes} />;
  }
  return <ImageSlot slot={slot ?? slotFor[kind]} locale={locale} sizes={sizes} objectPosition={objectPosition} />;
}
