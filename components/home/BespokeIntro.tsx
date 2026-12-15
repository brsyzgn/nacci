"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { localizedHref, type Locale } from "@/lib/i18n";
import { announceBespokeType } from "@/lib/bespoke/events";
import { IntroVisual } from "@/components/bespoke/IntroVisual";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal, RevealText } from "@/components/ui/Reveal";

/** Sub-`md` band (48rem). Landscape phones and every tablet stay on the original stage. */
const PORTRAIT_QUERY = "(max-width: 47.9375rem) and (orientation: portrait)";

function isPortrait() {
  return window.matchMedia(PORTRAIT_QUERY).matches;
}

function headerOffset() {
  const header = document.querySelector("header");
  return header?.getBoundingClientRect().bottom ?? 76;
}

/** Keep the tapped row visually still while the panel above it collapses. */
function pinRow(row: HTMLElement, lockedTop: number) {
  const jump = row.getBoundingClientRect().top - lockedTop;
  if (Math.abs(jump) > 0.5) {
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollBy(0, jump);
    root.style.scrollBehavior = prev;
  }
  return row.getBoundingClientRect().top;
}

/**
 * Bring the opened drawing into view only when it would sit under the header
 * or below the fold. A panel that already fits is left where the finger put it.
 */
function revealPanel(row: HTMLElement, reduce: boolean) {
  const top = row.getBoundingClientRect().top;
  const header = headerOffset();
  const button = row.querySelector("button");
  const buttonH = button?.offsetHeight ?? 0;
  const imageH = row.clientWidth * (5 / 4);
  const panelBottom = top + buttonH + imageH + 28;
  const above = header + 10 - top;
  const below = panelBottom - (window.innerHeight - 10);
  if (above <= 1 && below <= 1) return;
  const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
  if (above > 1) {
    window.scrollBy({ top: -above, behavior });
    return;
  }
  const room = top - header - 10;
  const delta = Math.min(below, Math.max(0, room));
  if (delta > 1) window.scrollBy({ top: delta, behavior });
}

function PortraitPanel({
  id,
  labelledBy,
  open,
  reduce,
  children,
}: {
  id: string;
  labelledBy: string;
  open: boolean;
  reduce: boolean;
  children: ReactNode;
}) {
  const [alive, setAlive] = useState(open);
  useEffect(() => {
    if (open) {
      setAlive(true);
      return;
    }
    const t = window.setTimeout(() => setAlive(false), reduce ? 0 : 480);
    return () => window.clearTimeout(t);
  }, [open, reduce]);

  return (
    <div className="intro-panel hidden">
      <div
        id={id}
        role="region"
        aria-labelledby={labelledBy}
        aria-hidden={!open}
        className={clsx(
          "grid transition-[grid-template-rows] duration-500 ease-luxe motion-reduce:transition-none",
          reduce && "!transition-none",
        )}
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={clsx(
              "origin-top pb-5 transition-[opacity,transform] duration-300 ease-luxe motion-reduce:transition-none",
              open ? "translate-y-0 opacity-100 delay-75" : "translate-y-2 opacity-0 delay-0",
              reduce && "!transition-none",
            )}
          >
            {alive ? children : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function Mark({ open }: { open: boolean }) {
  return (
    <span aria-hidden="true" className="relative mt-[0.55rem] h-3 w-3 shrink-0 text-champagne-deep">
      <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-current" />
      <span
        className={clsx(
          "absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-current transition-transform duration-500 ease-luxe motion-reduce:transition-none",
          open ? "scale-y-0" : "scale-y-100",
        )}
      />
    </span>
  );
}

export function BespokeIntro({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { intro } = dict;
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(true);
  const activeKind = intro.kinds[active] ?? intro.kinds[0];
  const href = localizedHref(locale, "/#begin");
  const stageRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const lockRef = useRef<{ el: HTMLElement; top: number } | null>(null);
  const gen = useRef(0);
  const activeRef = useRef(active);
  const openRef = useRef(open);
  activeRef.current = active;
  openRef.current = open;
  const reducePref = useReducedMotion() ?? false;
  const [settled, setSettled] = useState(false);
  useEffect(() => setSettled(true), []);
  const reduce = settled && reducePref;

  function choose(i: number, formType: string) {
    const row = rowRefs.current[i];
    const nextOpen = !(openRef.current && i === activeRef.current);
    activeRef.current = i;
    openRef.current = nextOpen;
    if (row && isPortrait()) lockRef.current = { el: row, top: row.getBoundingClientRect().top };
    if (nextOpen) announceBespokeType(formType);
    setActive(i);
    setOpen(nextOpen);
    const id = ++gen.current;
    const hold = reduce ? 0 : 480;
    const start = performance.now();
    const tick = () => {
      if (gen.current !== id) return;
      const lock = lockRef.current;
      if (lock && isPortrait()) lock.top = pinRow(lock.el, lock.top);
      if (performance.now() - start < hold) {
        requestAnimationFrame(tick);
        return;
      }
      const locked = lockRef.current;
      lockRef.current = null;
      if (locked && nextOpen && isPortrait()) revealPanel(locked.el, reduce);
    };
    requestAnimationFrame(tick);
  }

  return (
    <section id="bespoke" aria-labelledby="intro-title" className="section-y shade-t relative bg-pearl">
      <style>{`
        @media screen and (max-width: 47.9375rem) and (orientation: portrait) {
          #bespoke .intro-stage { display: none; }
          #bespoke .intro-link { display: none; }
          #bespoke .intro-toggle { display: flex; }
          #bespoke .intro-panel { display: block; }
        }
      `}</style>
      <div className="shell">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-9">
            <Eyebrow className="mb-10 text-champagne-deep">{intro.eyebrow}</Eyebrow>
            <RevealText as="h2" id="intro-title" text={intro.title} className="display-xl text-balance" />
          </div>
        </div>

        <div className="mt-20 grid gap-14 md:mt-28 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-6">
            <p className="label-caps mb-6 text-mute">{intro.hint}</p>
            <ul className="hairline-b [overflow-anchor:none]">
              {intro.kinds.map((kind, i) => {
                const isActive = i === active;
                const isOpen = open && isActive;
                const tabId = `intro-tab-${kind.id}`;
                const panelId = `intro-panel-${kind.id}`;
                return (
                  <li
                    key={kind.id}
                    ref={(node) => {
                      rowRefs.current[i] = node;
                    }}
                    className="scroll-mt-[calc(var(--header-h)+0.75rem)]"
                  >
                    <Link
                      href={href}
                      aria-current={isActive ? "true" : undefined}
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onClick={(e) => {
                        announceBespokeType(kind.formType);
                        const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
                        if (!fine && !isActive) {
                          e.preventDefault();
                          setActive(i);
                          stageRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                        }
                      }}
                      className="intro-link group hairline-t flex items-baseline gap-5 py-5 md:gap-8 md:py-6"
                    >
                      <span className="label-caps w-7 shrink-0 tabular-nums text-champagne-deep">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={clsx(
                          "display-md transition-[transform,color,font-style] duration-300 ease-luxe md:group-hover:translate-x-3",
                          isActive ? "text-ink md:translate-x-3 md:italic" : "text-ink/50 md:text-ink/45",
                        )}
                      >
                        {kind.label}
                      </span>
                    </Link>

                    <button
                      type="button"
                      id={tabId}
                      className="intro-toggle hairline-t hidden w-full items-start gap-5 py-5 text-left"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => choose(i, kind.formType)}
                      onKeyDown={(e) => {
                        if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
                        e.preventDefault();
                        const last = intro.kinds.length - 1;
                        const next =
                          e.key === "Home" ? 0 : e.key === "End" ? last : e.key === "ArrowDown" ? Math.min(last, i + 1) : Math.max(0, i - 1);
                        document.getElementById(`intro-tab-${intro.kinds[next].id}`)?.focus();
                      }}
                    >
                      <span className="label-caps mt-[0.55rem] w-7 shrink-0 tabular-nums text-champagne-deep">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className={clsx("display-md min-w-0 flex-1 text-balance", isOpen ? "text-ink" : "text-ink/55")}>
                        {kind.label}
                      </span>
                      <Mark open={isOpen} />
                    </button>

                    <PortraitPanel id={panelId} labelledBy={tabId} open={isOpen} reduce={reduce}>
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone">
                        <IntroVisual
                          kind={kind.id}
                          locale={locale}
                          sizes="92vw"
                          compact={false}
                          loading="lazy"
                          fetchPriority="high"
                        />
                      </div>
                    </PortraitPanel>
                  </li>
                );
              })}
            </ul>
            <Reveal className="mt-14" delay={0.1}>
              <ButtonLink href={href} onClick={() => announceBespokeType(activeKind.formType)}>
                {intro.cta}
              </ButtonLink>
            </Reveal>
          </div>

          <div ref={stageRef} className="intro-stage relative order-first scroll-mt-28 md:order-none md:col-span-6 xl:col-span-5 xl:col-start-8">
            <div className="md:sticky md:top-28">
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone">
                <AnimatePresence initial={false}>
                  <m.div
                    key={activeKind.id}
                    className="absolute inset-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { delay: 0.28, duration: 0.01 } }}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                  >
                    <IntroVisual kind={activeKind.id} locale={locale} sizes="(min-width:1280px) 35vw, (min-width:768px) 45vw, 92vw" />
                  </m.div>
                </AnimatePresence>
              </div>
              <p className="label-caps mt-5 flex justify-between text-mute" aria-hidden="true">
                <span>
                  {String(active + 1).padStart(2, "0")} / {String(intro.kinds.length).padStart(2, "0")}
                </span>
                <span>{activeKind.label}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
