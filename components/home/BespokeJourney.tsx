"use client";

import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { AnimatePresence, m, useInView, useReducedMotion, type Variants } from "framer-motion";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { format } from "@/lib/format";
import { localizedHref, type Locale } from "@/lib/i18n";
import { buildProcessSteps, type ProcessStep } from "@/lib/process-steps";
import { JourneyVisual } from "@/components/bespoke/JourneyVisual";
import { Arrow, ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { RevealText } from "@/components/ui/Reveal";

/** Slow, soft deceleration — nothing snaps. */
const EASE = [0.22, 1, 0.36, 1] as const;
/** Editorial dissolve. Opacity and scale share one duration so the two pictures cross, they don't cut. */
const IMAGE_MS = 900;
const IMAGE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const AUTOPLAY_MS = 6000;
const SWIPE_PX = 48;

// ─── state: current chapter + stacking order, always changed together ───────

interface SliderState {
  index: number;
  /** z-index per slide. The newest chapter is always on top. */
  z: number[];
}
type SliderAction = { type: "go"; to: number };

function sliderReducer(state: SliderState, action: SliderAction): SliderState {
  if (action.to === state.index || action.to < 0 || action.to >= state.z.length) return state;
  // The chapter that is leaving stays in front and dissolves. The next one sits
  // directly beneath it, already opaque, so the frame never opens onto the ground.
  const front = Math.max(...state.z) + 1;
  const z = state.z.map(() => 0);
  z[state.index] = front;
  z[action.to] = front - 1;
  return { index: action.to, z };
}

// ─── one layer of the image stack ───────────────────────────────────────────

/**
 * A chapter's picture. All six stay mounted (decoded before they are needed —
 * no blank frame). The leaving chapter stays in front: it fades 1 → 0 and
 * eases to scale 1.02. The arriving chapter is already opaque underneath and
 * settles from scale 1.03 → 1. The ground never shows through.
 *
 * The inline opacity is the settled value. The Web Animations API paints over
 * it for the duration of the dissolve, so a re-render cannot open a blank frame.
 */
function Slide({
  active,
  z,
  reduce,
  children,
}: {
  active: boolean;
  z: number;
  reduce: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const was = useRef(active);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || was.current === active) return;
    const from = was.current;
    was.current = active;
    if (typeof el.animate !== "function") return;

    const mine: Animation[] = [];
    const track = (animation: Animation) => {
      mine.push(animation);
      return animation;
    };

    // Arriving chapters are covered, so they can be opaque immediately.
    // Only the chapter in front needs to dissolve.
    track(
      el.animate([{ opacity: from ? 1 : 0 }, { opacity: active ? 1 : 0 }], {
        duration: reduce ? 180 : active ? 0 : IMAGE_MS,
        easing: IMAGE_EASING,
        fill: "both",
      }),
    );
    if (!reduce) {
      track(
        el.animate(
          active
            ? [{ transform: "scale(1.03)" }, { transform: "scale(1)" }]
            : [{ transform: "scale(1)" }, { transform: "scale(1.02)" }],
          { duration: IMAGE_MS, easing: IMAGE_EASING, fill: "both" },
        ),
      );
    }

    const previous = typeof el.getAnimations === "function" ? el.getAnimations() : [];
    previous.forEach((animation) => {
      if (!mine.includes(animation)) animation.cancel();
    });
  }, [active, reduce]);

  return (
    <div
      ref={ref}
      aria-hidden={!active}
      className="absolute inset-0"
      style={{ opacity: active ? 1 : 0, zIndex: z }}
    >
      {children}
    </div>
  );
}

// ─── the big italic counter ────────────────────────────────────────────────

function Counter({ number, className }: { number: string; className?: string }) {
  return (
    <span className={clsx("relative inline-block [font-variant-numeric:lining-nums]", className)}>
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={number}
          className="block"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE, delay: 0.05 } }}
          exit={{ opacity: 0, y: -8, transition: { duration: 0.28, ease: "easeIn" } }}
        >
          {number}
        </m.span>
      </AnimatePresence>
    </span>
  );
}

// ─── the words of one chapter ──────────────────────────────────────────────

const copyParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
  exit: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
};
const copyLine = (rise: number): Variants => ({
  hidden: { opacity: 0, y: rise },
  show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.26, ease: "easeIn" } },
});
const titleV = copyLine(10);
const textV = copyLine(8);

/**
 * Markup for one chapter's copy. Rendered once animated (inside AnimatePresence)
 * and once, invisible, per chapter to reserve the tallest height — so the
 * controls below never jump when a longer description arrives.
 */
function StepCopy({ step }: { step: ProcessStep }) {
  return (
    <>
      <p className="label-caps mb-6 hidden items-center gap-5 text-champagne-deep lg:flex">
        <span aria-hidden="true" className="h-px w-12 bg-current opacity-60" />
        {step.caption}
      </p>
      <m.h3
        variants={titleV}
        className="mb-5 text-balance font-serif text-[clamp(2.25rem,8.6vw,6rem)] font-normal leading-[0.98] tracking-[-0.024em] text-ink sm:text-[clamp(2.75rem,5.4vw,6rem)] lg:mb-8"
      >
        {step.title}
      </m.h3>
      <m.p
        variants={textV}
        className="max-w-[30rem] text-[clamp(1.125rem,1.4vw,1.375rem)] font-light leading-[1.7] text-charcoal"
      >
        {step.description}
      </m.p>
    </>
  );
}

// ─── editorial prev / next ─────────────────────────────────────────────────

function NavButton({
  direction,
  label,
  text,
  disabled,
  onClick,
}: {
  direction: "prev" | "next";
  label: string;
  text: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      // aria-disabled (not `disabled`) so keyboard focus is not lost on the last/first chapter.
      aria-disabled={disabled}
      onClick={() => {
        if (!disabled) onClick();
      }}
      className={clsx(
        "group label-caps inline-flex min-h-11 items-center gap-4 text-ink transition-opacity duration-700 ease-luxe",
        "aria-disabled:cursor-default aria-disabled:opacity-30",
      )}
    >
      {direction === "prev" ? (
        <>
          <Arrow className="rotate-180 group-hover:-translate-x-1" />
          <span>{text}</span>
        </>
      ) : (
        <>
          <span>{text}</span>
          <Arrow className="group-hover:translate-x-1" />
        </>
      )}
    </button>
  );
}

// ─── the section ───────────────────────────────────────────────────────────

export function BespokeJourney({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { journey } = dict;
  const steps = useMemo(() => buildProcessSteps(locale, dict), [locale, dict]);
  const total = steps.length;
  const totalLabel = String(total).padStart(2, "0");

  const [state, dispatch] = useReducer(sliderReducer, undefined, (): SliderState => ({
    index: 0,
    z: steps.map((_, i) => (i === 0 ? 1 : 0)),
  }));
  const { index } = state;
  const step = steps[index];

  const reduce = useReducedMotion() ?? false;
  // The first chapter is visible in the server HTML. Later chapters fade in.
  const [booted, setBooted] = useState(false);
  useEffect(() => setBooted(true), []);
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef, { amount: 0.4 });

  // ── autoplay: gentle, one-way, and it gives way to the visitor ──
  const [autoplay, setAutoplay] = useState(true); // permanently false after any interaction
  const [paused, setPaused] = useState(false); // hover / keyboard focus
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const onVisibility = () => setTabVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Pause while keyboard focus is inside the carousel. Read it after the focus
  // move settles — focusout can fire before the next element has focus.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setPaused(el.contains(document.activeElement));
      });
    };
    el.addEventListener("focusin", sync);
    el.addEventListener("focusout", sync);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("focusin", sync);
      el.removeEventListener("focusout", sync);
    };
  }, []);

  const autoplaying = autoplay && !reduce && !paused && inView && tabVisible && index < total - 1;
  useEffect(() => {
    if (!autoplaying) return;
    const timer = window.setTimeout(() => dispatch({ type: "go", to: index + 1 }), AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [autoplaying, index]);

  /** Every visitor-initiated move ends autoplay for good. */
  const go = (to: number) => {
    setAutoplay(false);
    dispatch({ type: "go", to });
  };

  // ── swipe / drag on the picture ──
  const press = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    press.current = { x: e.clientX, y: e.clientY };
    // Keep receiving the gesture even if a mouse drag leaves the picture.
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Capture is a nicety (drags that leave the picture); never a requirement.
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const start = press.current;
    press.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.3) go(index + (dx < 0 ? 1 : -1));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(index + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(index - 1);
    }
  };

  const ctaHref = localizedHref(locale, "/#begin");
  const status = format(journey.controls.status, { n: index + 1, total, title: step.title });

  return (
    <section id="journey" aria-labelledby="journey-title" className="relative bg-pearl">
      <div className="shell pt-[clamp(6rem,13vw,13rem)]">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-9">
            <Eyebrow className="mb-10 text-champagne-deep">{journey.eyebrow}</Eyebrow>
            <RevealText as="h2" id="journey-title" text={journey.title} className="display-xl text-balance" />
          </div>
        </div>
      </div>

      <div className="shell pb-[clamp(5rem,9vw,9rem)] pt-10 lg:pt-14">
        <div
          ref={rootRef}
          role="group"
          aria-roledescription="carousel"
          aria-label={journey.controls.region}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            if (e.currentTarget.contains(document.activeElement)) return;
            setPaused(false);
          }}
          // Editorial asymmetry: the picture owns ~60% (capped so it still fits the viewport
          // height), the words take the rest and sit close beside it.
          className="grid gap-8 lg:grid-cols-[max(24rem,min(58%,calc((100svh_-_8rem)*0.8)))_minmax(0,1fr)] lg:items-stretch lg:gap-x-[clamp(2.5rem,4.5vw,6rem)]"
        >
          {/* ── Picture ── */}
          <div>
            <div className="relative mx-auto w-full max-w-[34rem] sm:max-w-[38rem] lg:mx-0 lg:max-w-none">
              <div
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerCancel={() => (press.current = null)}
                onDragStart={(e) => e.preventDefault()}
                className="relative isolate aspect-[4/5] w-full touch-pan-y select-none overflow-hidden bg-night lg:cursor-grab lg:active:cursor-grabbing"
              >
                {steps.map((s, i) => (
                  <Slide key={s.id} active={i === index} z={state.z[i]} reduce={reduce}>
                    <JourneyVisual
                      kind={s.visual}
                      slot={s.slot}
                      objectPosition={s.objectPosition}
                      locale={locale}
                      active={i === index}
                      sizes="(min-width:1024px) 58vw, (min-width:640px) 38rem, 92vw"
                    />
                  </Slide>
                ))}
              </div>

              {/* Museum-label counter, cut into the picture's lower-left corner (desktop). */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 z-10 hidden items-end gap-4 bg-pearl pr-7 pt-4 text-ink lg:flex"
              >
                <Counter
                  number={step.number}
                  className="font-serif text-[clamp(4rem,7vw,6.5rem)] font-light italic leading-[0.9]"
                />
                <span className="pb-2 font-sans text-[0.65rem] font-medium uppercase tabular-nums tracking-[0.34em] text-mute">
                  / {totalLabel}
                </span>
              </div>
            </div>

            {/* Counter row (mobile / tablet): below the picture, its own line. */}
            <div
              aria-hidden="true"
              className="mx-auto mt-6 flex w-full max-w-[34rem] items-baseline justify-between sm:max-w-[38rem] lg:hidden"
            >
              <p className="flex items-baseline gap-3 text-ink">
                <Counter number={step.number} className="font-serif text-6xl font-light italic leading-none" />
                <span className="font-sans text-[0.65rem] font-medium uppercase tabular-nums tracking-[0.34em] text-mute">
                  / {totalLabel}
                </span>
              </p>
              <AnimatePresence mode="wait" initial={false}>
                <m.span
                  key={step.id}
                  className="label-caps text-right text-champagne-deep"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.6, delay: 0.1 } }}
                  exit={{ opacity: 0, transition: { duration: 0.2 } }}
                >
                  {step.caption}
                </m.span>
              </AnimatePresence>
            </div>
          </div>

          {/* ── Words + controls ── */}
          <div className="mx-auto w-full max-w-[34rem] sm:max-w-[38rem] lg:mx-0 lg:flex lg:max-w-[40rem] lg:flex-col">
            {/* The words sit on the picture's horizontal midline; the controls stay anchored to its foot. */}
            <div
              aria-live={autoplaying ? "off" : "polite"}
              aria-atomic="true"
              className="lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pt-[7.5rem]"
            >
              <p className="sr-only">{status}</p>
              <div className="relative">
                {/* Reserves the height of the longest chapter. */}
                <div aria-hidden="true" className="invisible grid">
                  {steps.map((s) => (
                    <div key={s.id} className="[grid-area:1/1]">
                      <StepCopy step={s} />
                    </div>
                  ))}
                </div>
                <m.div
                  key={step.id}
                  className="absolute inset-0"
                  variants={copyParent}
                  initial={!booted || reduce ? false : "hidden"}
                  animate="show"
                >
                  <StepCopy step={step} />
                </m.div>
              </div>
            </div>

            <div className="mt-8 lg:mt-12">
              <div className="flex items-center gap-5 text-mute" aria-hidden="true">
                <span className="label-caps tabular-nums">{step.number}</span>
                <span className="relative block h-px flex-1 bg-ink/15">
                  <m.span
                    className="absolute inset-0 origin-left bg-charcoal"
                    initial={false}
                    animate={{ scaleX: (index + 1) / total }}
                    transition={{ duration: reduce ? 0 : 1, ease: EASE }}
                  />
                </span>
                <span className="label-caps tabular-nums">{totalLabel}</span>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <NavButton
                  direction="prev"
                  label={journey.controls.previousLabel}
                  text={journey.controls.previous}
                  disabled={index === 0}
                  onClick={() => go(index - 1)}
                />
                {index === total - 1 ? (
                  // The story ends where the visitor's own begins.
                  <ButtonLink href={ctaHref} size="sm">
                    {journey.cta}
                  </ButtonLink>
                ) : (
                  <NavButton
                    direction="next"
                    label={journey.controls.nextLabel}
                    text={journey.controls.next}
                    disabled={false}
                    onClick={() => go(index + 1)}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
