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

interface SheetProps {
  gem: Gemstone;
  locale: Locale;
  gems: Dictionary["gems"];
  onClose: () => void;
  onCreate: () => void;
  onConsult: () => void;
  panelRef: React.Ref<HTMLElement>;
}

/**
 * Phones and tablets: a bottom sheet. The stone's image sits across its top
 * edge — the orbit's own stone flies there and hands over to it.
 */
export function GemstoneBottomSheet({ gem, locale, gems, onClose, onCreate, onConsult, panelRef }: SheetProps) {
  const image = DETAIL.sheetImage;
  return (
    <m.aside
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={TITLE_ID}
      tabIndex={-1}
      initial={{ opacity: 0, y: "40%" }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 0.8, 0.2, 1] } }}
      exit={{ opacity: 0, y: "30%", transition: { duration: 0.38, ease: [0.4, 0, 0.6, 1] } }}
      className="fixed inset-x-0 bottom-0 z-[60] flex flex-col border-t border-champagne/35 bg-night/92 text-pearl outline-none backdrop-blur-xl"
      style={{ height: `min(${DETAIL.sheetRatio * 100}svh, ${DETAIL.sheetMax}px)` }}
    >
      {/* The stone crosses the sheet's top edge. */}
      <m.div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 z-10"
        style={{ width: image, height: image, top: -image / 2, x: "-50%" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: 0.3, duration: 0.4 } }}
      >
        <GemImage key={gem.id} gem={gem} className="h-full w-full" />
      </m.div>

      <div className="flex items-start justify-end px-6 pt-2">
        <CloseButton label={gems.close} onClick={onClose} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-4" style={{ paddingTop: image / 2 - 36 }}>
        <GemHeading gem={gem} className="text-center" />
        <div className="mt-6">
          <GemFacts gem={gem} gems={gems} />
        </div>
      </div>

      <div className="border-t border-pearl/12 px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <GemActions locale={locale} gems={gems} gem={gem} onCreate={onCreate} onConsult={onConsult} />
      </div>
    </m.aside>
  );
}
