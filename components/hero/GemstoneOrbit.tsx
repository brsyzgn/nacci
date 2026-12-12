"use client";

import { useMemo } from "react";
import { getOrbitStones } from "@/data/gemstones";
import type { Dictionary } from "@/content/en";
import type { Locale } from "@/lib/i18n";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { Gemstone } from "./Gemstone";
import { GemstoneTooltip } from "./GemstoneTooltip";
import { prefetchDetailImage } from "./gem-image";
import { useGemstoneOrbit } from "./useGemstoneOrbit";

interface GemstoneOrbitProps {
  locale: Locale;
  gems: Dictionary["gems"];
  selectedId: string | null;
  /** The detail card is a right-hand panel (wide screens) rather than a bottom sheet. */
  panelMode: boolean;
  onSelect: (id: string) => void;
  onDismiss: () => void;
}

/**
 * The orbital gemstone composition. Must be a direct child of the hero
 * section: the section is the pointer host, and the stones' z-indexes
 * (rear < 50 < front) interleave with the copy, which sits at z-50 — so rear
 * stones pass *behind* the type and front stones pass in front of it.
 *
 * Mouse / touch are hit-tested in the animation loop (stones keep moving, the
 * layer never blocks the hero's own links). Keyboard and screen-reader users
 * get real buttons: one Tab stop, arrow keys to move along the ring.
 */
export function GemstoneOrbit({ locale, gems, selectedId, panelMode, onSelect, onDismiss }: GemstoneOrbitProps) {
  const reducedMotion = usePrefersReducedMotion();
  const specs = useMemo(() => getOrbitStones(locale), [locale]);
  const prefetch = useMemo(() => new Map(specs.map((s) => [s.id, s.detailSrc])), [specs]);

  const { containerRef, labelRef, stoneRefs } = useGemstoneOrbit(specs, reducedMotion, {
    selectedId,
    panelMode,
    onSelect,
    onDismiss,
    onIntent: (id) => prefetchDetailImage(prefetch.get(id) ?? null),
  });

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const current = (e.target as Element).closest<HTMLElement>("[data-gem]");
    if (!current) return;
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-gem]")).filter(
      (b) => b.style.display !== "none",
    );
    const at = buttons.indexOf(current);
    if (at < 0) return;
    let next = at;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (at + 1) % buttons.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (at - 1 + buttons.length) % buttons.length;
    else if (e.key === "Home") next = 0;
    else next = buttons.length - 1;
    e.preventDefault();
    buttons[next]?.focus({ preventScroll: true });
  };

  // Roving tabindex: whichever stone has focus becomes the Tab stop.
  const onFocus = (e: React.FocusEvent<HTMLDivElement>) => {
    const target = (e.target as Element).closest<HTMLElement>("[data-gem]");
    if (!target) return;
    e.currentTarget.querySelectorAll<HTMLElement>("[data-gem]").forEach((b) => {
      b.tabIndex = b === target ? 0 : -1;
    });
  };

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={gems.orbitLabel}
      className="pointer-events-none absolute inset-0"
      data-orbit
      onKeyDown={onKeyDown}
      onFocus={onFocus}
    >
      {specs.map((spec, i) => (
        <Gemstone
          key={spec.id}
          spec={spec}
          label={gems.open.replace("{name}", spec.copy.ariaName)}
          open={selectedId === spec.id}
          tabStop={i === 0}
          onActivate={onSelect}
          itemRef={stoneRefs[i].item}
          innerRef={stoneRefs[i].inner}
        />
      ))}
      <GemstoneTooltip tooltipRef={labelRef} />
    </div>
  );
}
