"use client";

import { Fragment } from "react";
import { m } from "framer-motion";
import clsx from "clsx";

const EASE = [0.22, 0.8, 0.2, 1] as const;

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
  as?: "div" | "p" | "li" | "span" | "section" | "header" | "figure";
}

/** Soft fade + small rise, triggered once when scrolled into view. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 22,
  duration = 1.2,
  as = "div",
}: RevealProps) {
  const Comp = m[as];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration, delay, ease: EASE }}
    >
      {children}
    </Comp>
  );
}

interface MaskImageProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  from?: "bottom" | "top" | "left" | "right";
  /** Initial inner scale; settles slowly to 1 as the mask opens. */
  scaleFrom?: number;
  /** Mask-opening duration in seconds (the picture settles ~1.5x slower). */
  duration?: number;
}

const insets = {
  bottom: "inset(100% 0% 0% 0%)",
  top: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
} as const;

/** Mask reveal for imagery: the frame opens, the picture settles. */
export function MaskImage({
  children,
  className,
  delay = 0,
  from = "bottom",
  scaleFrom = 1.14,
  duration = 1.6,
}: MaskImageProps) {
  return (
    <m.div
      className={clsx("relative overflow-hidden", className)}
      initial={{ clipPath: insets[from] }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration, delay, ease: [0.65, 0, 0.2, 1] }}
    >
      <m.div
        className="absolute inset-0"
        initial={{ scale: scaleFrom }}
        whileInView={{ scale: 1 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: duration * 1.5, delay, ease: EASE }}
      >
        {children}
      </m.div>
    </m.div>
  );
}

interface RevealTextProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  id?: string;
  className?: string;
  delay?: number;
  /** Reveal immediately on mount (hero) instead of on scroll. */
  immediate?: boolean;
  /** BCP-47 language of the text when it differs from the page (e.g. brand names). */
  lang?: string;
  stagger?: number;
}

/** Word-by-word masked rise. Wrap-safe: works at any line length. */
export function RevealText({
  text,
  as = "h2",
  id,
  className,
  delay = 0,
  immediate = false,
  lang,
  stagger = 0.06,
}: RevealTextProps) {
  const Comp = m[as];
  const words = text.split(" ");
  return (
    <Comp
      id={id}
      lang={lang}
      className={className}
      {...(as === "span" ? { "aria-hidden": true } : { "aria-label": text })}
      initial="hidden"
      {...(immediate
        ? { animate: "shown" }
        : { whileInView: "shown", viewport: { once: true, margin: "0px 0px -15% 0px" } })}
      transition={{ staggerChildren: stagger, delayChildren: delay }}
    >
      {words.map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <span
            aria-hidden="true"
            className="inline-block overflow-hidden pb-[0.14em] -mb-[0.14em] align-bottom"
          >
            <m.span
              className="inline-block will-change-transform"
              variants={{
                hidden: { y: "110%", opacity: 0 },
                shown: { y: "0%", opacity: 1, transition: { duration: 1.25, ease: EASE } },
              }}
            >
              {word}
            </m.span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Comp>
  );
}
