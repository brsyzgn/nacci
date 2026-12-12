"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { localizedHref, type Locale } from "@/lib/i18n";
import { format } from "@/lib/format";
import type { ReferenceCategory, ReferenceItem } from "@/types/content";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { fixedAspect, frameAspect } from "@/lib/frames";
import { site } from "@/lib/site";
import { MaskImage } from "@/components/ui/Reveal";

type Filter = "all" | ReferenceCategory;

const spanClass: Record<number, string> = {
  3: "lg:col-span-3",
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  6: "lg:col-span-6",
  7: "lg:col-span-7",
};
const startClass: Record<number, string> = {
  1: "lg:col-start-1",
  2: "lg:col-start-2",
  3: "lg:col-start-3",
  4: "lg:col-start-4",
  5: "lg:col-start-5",
  6: "lg:col-start-6",
  7: "lg:col-start-7",
  8: "lg:col-start-8",
  9: "lg:col-start-9",
};
const offsetClass = { none: "lg:mt-0", sm: "lg:mt-14", md: "lg:mt-28", lg: "lg:mt-44" } as const;

/**
 * Used when a category filter is active (the full layout would leave awkward
 * gaps). Keeps each image in its own frame ratio — only column/offset change.
 */
const filteredSpan = { tall: 5, square: 4, landscape: 7, portrait: 4 } as const;
function filteredLayout(item: ReferenceItem, i: number): ReferenceItem["layout"] {
  const aspect = item.layout.aspect;
  const span = filteredSpan[aspect];
  return i % 2 === 0
    ? { aspect, span, start: 1, offset: "none" }
    : { aspect, span, start: 12 - span, offset: "md" };
}

export function ReferencesGallery({
  locale,
  dict,
  items,
}: {
  locale: Locale;
  dict: Dictionary;
  items: ReferenceItem[];
}) {
  const r = dict.references;
  const [filter, setFilter] = useState<Filter>("all");
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const visible = useMemo(
    () => (filter === "all" ? items : items.filter((i) => i.category === filter)),
    [items, filter],
  );
  const filters: Filter[] = ["all", "bespoke", "private", "signature", "collaboration"];

  const close = useCallback(() => {
    setOpenIndex(null);
    triggerRef.current?.focus();
  }, []);

  return (
    <div>
      {/* Filters */}
      <div role="group" aria-label={r.eyebrow} className="hairline-b -mx-1 mb-16 flex flex-wrap gap-x-9 gap-y-3 px-1 pb-5 md:mb-24">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={clsx(
              "label-caps relative py-2 transition-colors duration-500",
              filter === f ? "text-ink" : "text-mute hover:text-ink",
            )}
          >
            {r.filters[f]}
            <span
              aria-hidden="true"
              className={clsx(
                "absolute inset-x-0 bottom-0 h-px origin-left bg-champagne-deep transition-transform duration-700 ease-luxe",
                filter === f ? "scale-x-100" : "scale-x-0",
              )}
            />
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="grid min-h-[22rem] place-items-center border border-dashed border-ink/20 px-6 py-20 text-center">
          <div>
            <p className="display-md mb-4">{r.empty.title}</p>
            <p className="mx-auto max-w-sm text-mute">{r.empty.text}</p>
          </div>
        </div>
      ) : (
        <ul className="grid gap-y-14 md:grid-cols-2 md:gap-x-8 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-20">
          {visible.map((item, i) => {
            const layout = filter === "all" ? item.layout : filteredLayout(item, i);
            return (
              <li
                key={item.id}
                className={clsx(
                  "max-md:[&:nth-child(3n+2)]:ml-auto max-md:[&:nth-child(3n+2)]:w-[84%] max-md:[&:nth-child(3n)]:w-[72%]",
                  i % 2 === 1 && layout.offset === "none" ? "md:mt-20 lg:mt-0" : i % 2 === 1 ? "md:mt-20" : "",
                  spanClass[layout.span],
                  startClass[layout.start],
                  offsetClass[layout.offset],
                )}
              >
                <button
                  type="button"
                  className="group block w-full text-left"
                  onClick={(e) => {
                    triggerRef.current = e.currentTarget;
                    setOpenIndex(i);
                  }}
                  aria-label={`${r.view}: ${item.title[locale]} — ${item.subtitle[locale]}`}
                >
                  <MaskImage
                    className={clsx("w-full bg-stone", frameAspect[layout.aspect])}
                    delay={(i % 2) * 0.12}
                    scaleFrom={1.02}
                    duration={1.2}
                  >
                    <div className="absolute inset-0 transition-transform duration-[1200ms] ease-luxe group-hover:scale-[1.03] group-focus-visible:scale-[1.03]">
                      <ImageSlot
                        slot={item.imageSlot}
                        locale={locale}
                        sizes="(min-width:1024px) 40vw, (min-width:768px) 50vw, 94vw"
                      />
                    </div>
                  </MaskImage>

                  {/* Portfolio caption — editorial name, quiet metadata */}
                  <div className="mt-5 flex items-baseline justify-between gap-6">
                    <div className="min-w-0">
                      <p lang="fr" className="font-serif text-[1.65rem] font-light uppercase leading-none tracking-[0.1em] md:text-[1.9rem]">
                        <span className="inline-block bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:100%_100%] bg-no-repeat pb-[0.35em] transition-[background-size] duration-[900ms] ease-luxe group-hover:bg-[length:100%_1px] group-hover:bg-[position:0%_100%] group-focus-visible:bg-[length:100%_1px]">{item.title[locale]}</span>
                      </p>
                      <p className="mt-3 text-[0.95rem] font-light text-charcoal">{item.subtitle[locale]}</p>
                    </div>
                    <p className="label-caps shrink-0 text-right text-[0.62rem] text-mute">
                      {r.filters[item.category]}
                      {item.year ? <span className="ml-3 tabular-nums">{item.year}</span> : null}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <AnimatePresence>
        {openIndex !== null && visible[openIndex] ? (
          <Lightbox
            key="lightbox"
            locale={locale}
            dict={dict}
            items={visible}
            index={openIndex}
            onIndex={setOpenIndex}
            onClose={close}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Lightbox({
  locale,
  dict,
  items,
  index,
  onIndex,
  onClose,
}: {
  locale: Locale;
  dict: Dictionary;
  items: ReferenceItem[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const r = dict.references;
  const lb = r.lightbox;
  const item = items[index];
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const total = items.length;

  const go = useCallback(
    (dir: 1 | -1) => onIndex((index + dir + total) % total),
    [index, total, onIndex],
  );

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Tab") {
        const f = Array.from(rootRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]") ?? []);
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  return (
    <m.div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${lb.label}: ${item.title[locale]}`}
      data-tone="dark"
      className="fixed inset-0 z-[70] flex flex-col bg-night/97 text-pearl backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
      transition={{ duration: 0.7 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex items-center justify-between px-[var(--gutter)] py-5">
        <p className="label-caps tabular-nums text-pearl/60" aria-live="polite">
          {format(lb.count, { n: index + 1, total })}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="label-caps group flex items-center gap-3 py-2 text-pearl/80 hover:text-pearl"
        >
          {lb.close}
          <span aria-hidden="true" className="relative block h-4 w-4">
            <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-current" />
            <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-current" />
          </span>
        </button>
      </div>

      <div
        className="grid min-h-0 flex-1 items-center gap-8 px-[var(--gutter)] pb-8 lg:grid-cols-12 lg:gap-12"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="flex min-h-0 justify-center lg:col-span-8">
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={item.id}
              className={clsx(
                "relative max-h-[62vh] min-h-0 w-auto max-w-full bg-night-soft lg:max-h-[74vh]",
                fixedAspect[item.layout.aspect],
              )}
              style={{ height: "74vh" }}
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
              transition={{ duration: 0.8 }}
            >
              <ImageSlot slot={item.imageSlot} locale={locale} sizes="(min-width:1024px) 60vw, 100vw" compact={false} />
            </m.div>
          </AnimatePresence>
        </div>

        <div className="lg:col-span-4">
          <p className="label-caps mb-5 text-champagne-soft">{r.filters[item.category]}</p>
          <h2 lang="fr" className="display-md mb-3 uppercase tracking-[0.08em]">{item.title[locale]}</h2>
          <p className="mb-8 text-lg font-light text-pearl/70">{item.subtitle[locale]}</p>
          {item.year ? (
            <p className="label-caps mb-8 text-pearl/60">
              {r.year} — <span className="tabular-nums">{item.year}</span>
            </p>
          ) : null}
          {item.description[locale] ? (
            <p className="lead max-w-sm text-pearl/75">{item.description[locale]}</p>
          ) : item.placeholder && site.showImageBriefs ? (
            <p className="max-w-sm text-sm font-light italic text-pearl/50">{r.placeholderNotice}</p>
          ) : null}

          <Link
            href={localizedHref(locale, `/references/${item.id}`)}
            className="label-caps link-line mt-10 inline-flex items-center gap-3 text-pearl"
          >
            {r.detail.viewStory}
            <span aria-hidden="true">→</span>
          </Link>

          <div className="mt-10 flex gap-3">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={lb.previous}
              className="grid h-12 w-12 place-items-center border border-pearl/25 transition-colors duration-500 hover:border-pearl hover:bg-pearl hover:text-ink"
            >
              <svg aria-hidden="true" width="18" height="10" viewBox="0 0 22 10" fill="none">
                <path d="M22 5H2M6 1L2 5l4 4" stroke="currentColor" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={lb.next}
              className="grid h-12 w-12 place-items-center border border-pearl/25 transition-colors duration-500 hover:border-pearl hover:bg-pearl hover:text-ink"
            >
              <svg aria-hidden="true" width="18" height="10" viewBox="0 0 22 10" fill="none">
                <path d="M0 5h20M16 1l4 4-4 4" stroke="currentColor" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </m.div>
  );
}
