"use client";

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence } from "framer-motion";
import type { Dictionary } from "@/content/en";
import { getOrbitStones } from "@/data/gemstones";
import { announceBespokeStone } from "@/lib/bespoke/events";
import type { Locale } from "@/lib/i18n";
import { GemstoneBottomSheet } from "./GemstoneBottomSheet";
import { GemstoneDetailCard } from "./GemstoneDetailCard";
import { prefetchDetailImage } from "./gem-image";

interface DetailProps {
  locale: Locale;
  gems: Dictionary["gems"];
  selectedId: string | null;
  panelMode: boolean;
  /** `restoreFocus: false` when the visitor is being taken elsewhere (form, contact). */
  onClose: (restoreFocus?: boolean) => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
/** On wide screens the card is non-modal; scrolling the hero away this far dismisses it. */
const SCROLL_DISMISS = 160;

/**
 * ONE reusable detail card for every stone: a floating panel on wide screens,
 * a bottom sheet below. Owns focus (in on open; back to the stone on close),
 * Escape, scroll behaviour and the hand-off into the bespoke request form.
 */
export function GemstoneDetail({ locale, gems, selectedId, panelMode, onClose }: DetailProps) {
  const specs = useMemo(() => getOrbitStones(locale), [locale]);
  const gem = selectedId ? (specs.find((s) => s.id === selectedId) ?? null) : null;
  const panelRef = useRef<HTMLElement | null>(null);
  const open = gem !== null;
  // Portals need the document: false on the server and during hydration, true afterwards.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  // Focus moves into the card when it opens (not when switching stones) and Escape closes it.
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(raf);
  }, [open, panelMode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose(true);
        return;
      }
      // The bottom sheet is modal: keep Tab inside it.
      if (e.key === "Tab" && !panelMode && panelRef.current) {
        const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === panelRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, panelMode, onClose]);

  // Sheet: the page behind is locked. Panel: scrolling the hero away dismisses the card.
  useEffect(() => {
    if (!open) return;
    if (!panelMode) {
      const root = document.documentElement;
      const previous = root.style.overflow;
      root.style.overflow = "hidden";
      return () => {
        root.style.overflow = previous;
      };
    }
    const startY = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > SCROLL_DISMISS) onClose(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open, panelMode, onClose]);

  useEffect(() => {
    if (gem) prefetchDetailImage(gem.detailSrc);
  }, [gem]);

  const create = useCallback(() => {
    if (!gem) return;
    onClose(false);
    // Next frame: the sheet's scroll lock is released by then, so the form can scroll into view.
    // The cut (and, for fancy diamonds, the colour) pre-fill the configurator's matching options.
    const options: Record<string, string> = { cut: gem.cut };
    if (gem.material === "pink-diamond") options.fancyColor = "pink";
    if (gem.material === "yellow-diamond") options.fancyColor = "yellow";
    requestAnimationFrame(() => announceBespokeStone(gem.stone, gem.copy.formLabel, options));
  }, [gem, onClose]);

  const leave = useCallback(() => onClose(false), [onClose]);
  const close = useCallback(() => onClose(true), [onClose]);

  if (!mounted) return null;

  const props = gem ? { gem, locale, gems, onClose: close, onCreate: create, onConsult: leave, panelRef } : null;

  return createPortal(
    <AnimatePresence>
      {props ? (
        panelMode ? (
          <GemstoneDetailCard key="card" {...props} />
        ) : (
          <GemstoneBottomSheet key="sheet" {...props} />
        )
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
