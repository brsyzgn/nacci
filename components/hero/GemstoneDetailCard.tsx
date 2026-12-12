"use client";

import { m } from "framer-motion";
import type { Dictionary } from "@/content/en";
import type { Locale } from "@/lib/i18n";
import type { Gemstone } from "@/types/gemstones";
import { DETAIL } from "@/lib/orbit";
import {
  CloseButton,
  GemActions,
  GemFacts,
  GemHeading,
  GemImage,
  TITLE_ID,
} from "./GemstoneDetailContent";

interface CardProps {
  gem: Gemstone;
  locale: Locale;
  gems: Dictionary["gems"];
  onClose: () => void;
  onCreate: () => void;
  onConsult: () => void;
  panelRef: React.Ref<HTMLElement>;
}

/**
 * Desktop: a floating panel on the right. The orbit stays visible (and keeps
 * moving, slowly) to its left; the panel never covers the stone it describes.
 */
export function GemstoneDetailCard({ gem, locale, gems, onClose, onCreate, onConsult, panelRef }: CardProps) {
  return (
    <div
      className="pointer-events-none fixed inset-y-0 z-[60] flex items-center pt-[var(--header-h)]"
      style={{ right: DETAIL.panelInset, width: "clamp(380px, 30vw, 500px)" }}
    >
      <m.aside
        ref={panelRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby={TITLE_ID}
        tabIndex={-1}
        initial={{ opacity: 0, x: 32, scale: 0.97 }}
        animate={{ opacity: 1, x: 0, scale: 1, transition: { duration: 0.55, ease: [0.22, 0.8, 0.2, 1] } }}
        exit={{ opacity: 0, x: 18, scale: 0.985, transition: { duration: 0.32, ease: [0.4, 0, 0.6, 1] } }}
        className="pointer-events-auto flex max-h-[calc(100svh-var(--header-h)-2.5rem)] w-full flex-col border border-champagne/30 bg-night/80 text-pearl shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] outline-none backdrop-blur-xl"
      >
        <div className="flex items-start justify-between gap-4 px-7 pt-6">
          <GemHeading gem={gem} />
          <CloseButton label={gems.close} onClick={onClose} className="-mr-1 -mt-1" />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 pb-4 pt-2 [scrollbar-width:thin]">
          <GemImage gem={gem} className="mx-auto h-[min(28svh,250px)]" />
          <GemFacts gem={gem} gems={gems} />
        </div>

        <div className="border-t border-pearl/12 px-7 pb-5 pt-5">
          <GemActions locale={locale} gems={gems} gem={gem} onCreate={onCreate} onConsult={onConsult} />
        </div>
      </m.aside>
    </div>
  );
}
