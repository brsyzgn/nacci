"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import clsx from "clsx";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { useTileStage, type StageConfig } from "./stage/useTileStage";

export interface ObjectItem {
  id: string;
  /** Visible name under the object. */
  label: string;
  /** Accessible name of the control ("Sarı Altın seç"). */
  aria: string;
  /** Static artwork — shown while the stage loads and whenever WebGL is unavailable. */
  poster: string;
  posterSizes?: string;
}

/**
 * A row of physical-looking samples that turn slowly on their own axis.
 *
 * Every sample is a real <button> (aria-pressed, keyboard, 44 px+ target); the
 * object itself is painted by the row's shared WebGL stage into the button's
 * empty `data-slot`. Desktop: one even row of five. Phones: a snap carousel,
 * so each object keeps a generous size instead of being squeezed.
 */
/** Tailwind needs literal class names. The five-up row is the grid every other row is cut from. */
const COLUMNS: Record<number, string> = { 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4", 5: "md:grid-cols-5" };

export function ObjectRow({
  items,
  selectedId = "",
  selectedIds,
  onSelect,
  stage,
  labelledBy,
  copy,
  selectedRef,
}: {
  items: ObjectItem[];
  /** Single choice. */
  selectedId?: string;
  /** Multiple choice — the chosen objects grow, none recedes. Takes precedence over `selectedId`. */
  selectedIds?: readonly string[];
  onSelect: (id: string) => void;
  stage: StageConfig;
  labelledBy: string;
  copy: { select: string; selected: string; swipe: string };
  /** Receives the selected button (for "change" shortcuts). */
  selectedRef?: (el: HTMLButtonElement | null) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const { status, engine, generation } = useTileStage(rootRef, stage, { reducedMotion: reduced });
  const multiple = selectedIds !== undefined;
  const isChosen = (id: string) => (multiple ? selectedIds.includes(id) : id === selectedId);
  const anyChosen = multiple ? selectedIds.length > 0 : !!selectedId;
  const chosenKey = multiple ? selectedIds.join("|") : selectedId;
  const columns = Math.min(5, Math.max(2, items.length));

  // Push the choice into the stage: the chosen object grows, the others recede.
  useEffect(() => {
    const eng = engine.current;
    if (!eng) return;
    items.forEach((it, i) => {
      const chosen = multiple ? chosenKey.split("|").includes(it.id) : it.id === chosenKey;
      eng.set(i, { selected: chosen ? 1 : 0, dim: !multiple && chosenKey && !chosen ? 1 : 0 });
    });
  }, [chosenKey, multiple, status, generation, items, engine]);

  // Phones: keep the chosen object in view inside the snap carousel (only moves the
  // carousel itself, never the page).
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useLayoutEffect(() => {
    const sc = scrollerRef.current;
    if (!sc) return;
    const measure = () => {
      const overflows = sc.scrollWidth > sc.clientWidth + 8;
      const atEnd = sc.scrollLeft + sc.clientWidth >= sc.scrollWidth - 8;
      setMore(overflows && !atEnd);
    };
    measure();
    sc.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(sc);
    return () => {
      sc.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, [items.length]);
  useEffect(() => {
    const sc = scrollerRef.current;
    const btn = sc?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (!sc || !btn || sc.scrollWidth <= sc.clientWidth + 1) return;
    const a = btn.getBoundingClientRect();
    const b = sc.getBoundingClientRect();
    const delta = a.left + a.width / 2 - (b.left + b.width / 2);
    sc.scrollBy({ left: delta, behavior: reduced ? "auto" : "smooth" });
  }, [chosenKey, reduced]);

  const hover = (i: number, v: number) => engine.current?.set(i, { hover: v });

  return (
    <div>
    <div
      ref={scrollerRef}
      role="group"
      aria-labelledby={labelledBy}
      className="cfg-scroller -mx-[var(--gutter)] snap-x snap-mandatory overflow-x-auto overscroll-x-contain px-[var(--gutter)] md:mx-0 md:snap-none md:overflow-visible md:px-0"
    >
      <div
        ref={rootRef}
        data-stage={status}
        style={columns < 5 ? ({ "--row-w": `${(columns / 5) * 100}%` } as React.CSSProperties) : undefined}
        className={clsx(
          "relative flex w-max gap-2 md:grid md:w-full md:gap-2 xl:gap-4",
          COLUMNS[columns],
          columns < 5 && "md:max-w-[var(--row-w)]",
        )}
      >
        {items.map((it, i) => {
          const chosen = isChosen(it.id);
          const dim = !multiple && anyChosen && !chosen;
          return (
            <button
              key={it.id}
              ref={chosen ? selectedRef : undefined}
              type="button"
              aria-pressed={chosen}
              aria-label={it.aria}
              data-selected={chosen}
              data-dim={dim}
              onClick={() => onSelect(it.id)}
              onPointerEnter={(e) => e.pointerType === "mouse" && hover(i, 1)}
              onPointerLeave={(e) => e.pointerType === "mouse" && hover(i, 0)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && hover(i, 1)}
              onBlur={() => hover(i, 0)}
              className="group relative z-[1] flex w-[38vw] max-w-[13rem] shrink-0 snap-center flex-col items-center px-1 pb-3 pt-1 outline-none md:w-auto md:max-w-none md:px-2"
            >
              <span data-slot className="relative block aspect-square w-full">
                <Image
                  data-poster
                  src={it.poster}
                  alt=""
                  fill
                  sizes={it.posterSizes ?? "(min-width: 768px) 18vw, 46vw"}
                  quality={90}
                  draggable={false}
                  className={clsx(
                    "select-none object-contain p-[6%] transition-[opacity,transform] duration-700 ease-luxe",
                    // Static stand-in only: the live stage draws its own scale / recede.
                    "group-data-[selected=true]:scale-[1.08] group-data-[dim=true]:opacity-55",
                    "group-hover:scale-[1.05]",
                    "[[data-stage=webgl]_&]:opacity-0",
                  )}
                />
              </span>

              <span className="relative mt-1 flex min-h-[3.1rem] flex-col items-center text-center">
                <span
                  className={clsx(
                    "label-caps transition-[color,opacity,letter-spacing] duration-500 ease-luxe",
                    chosen ? "text-ink" : "text-ink/60 group-hover:text-ink group-focus-visible:text-ink",
                    dim && "opacity-80",
                  )}
                >
                  {it.label}
                </span>
                <span aria-hidden="true" className="relative mt-1.5 block h-4 w-full">
                  <span
                    className={clsx(
                      "label-caps absolute inset-x-0 top-0 text-[0.56rem] text-mute opacity-0 transition-opacity duration-500 ease-luxe",
                      !chosen && "group-hover:opacity-100 group-focus-visible:opacity-100",
                    )}
                  >
                    {copy.select}
                  </span>
                  <span
                    className={clsx(
                      "label-caps absolute inset-x-0 top-0 flex items-center justify-center gap-2 text-[0.56rem] text-champagne-deep transition-opacity duration-500 ease-luxe",
                      chosen ? "opacity-100" : "opacity-0",
                    )}
                  >
                    <span className="h-1 w-1 rounded-full bg-champagne" />
                    {copy.selected}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={clsx(
                    "mt-1 block h-px w-8 origin-center bg-champagne-deep transition-transform duration-700 ease-luxe",
                    chosen ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </span>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 border border-transparent transition-colors duration-300 group-focus-visible:border-champagne-deep/60"
              />
            </button>
          );
        })}
      </div>
    </div>
    {more ? (
      <p className="mt-1 flex items-center justify-end gap-3 md:hidden">
        <span className="label-caps text-[0.58rem] tracking-[0.24em] text-mute">{copy.swipe}</span>
        <span aria-hidden="true" className="cfg-swipe-arrow relative block h-px w-8 bg-champagne-deep/80">
          <span className="absolute -right-px top-1/2 h-[5px] w-[5px] -translate-y-1/2 rotate-45 border-t border-r border-champagne-deep" />
        </span>
      </p>
    ) : null}
    </div>
  );
}
