"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { localizedHref, type Locale } from "@/lib/i18n";
import { announceBespokeType } from "@/lib/bespoke/events";
import { IntroVisual } from "@/components/bespoke/IntroVisual";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { MaskImage, Reveal, RevealText } from "@/components/ui/Reveal";

export function BespokeIntro({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { intro } = dict;
  const [active, setActive] = useState(0);
  const activeKind = intro.kinds[active];
  const href = localizedHref(locale, "/#begin");

  return (
    <section id="bespoke" aria-labelledby="intro-title" className="section-y shade-t relative bg-pearl">
      <div className="shell">
        {/* Headline row */}
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-9">
            <Eyebrow className="mb-10 text-champagne-deep">{intro.eyebrow}</Eyebrow>
            <RevealText as="h2" id="intro-title" text={intro.title} className="display-xl text-balance" />
          </div>
        </div>

        {/* Index + image */}
        <div className="mt-20 grid gap-14 md:mt-28 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-6 xl:col-span-6">
            <p className="label-caps mb-6 hidden text-mute lg:block">{intro.hint}</p>
            <ul className="hairline-b">
              {intro.kinds.map((kind, i) => {
                const isActive = i === active;
                return (
                  <li key={kind.id}>
                    <Link
                      href={href}
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onClick={() => announceBespokeType(kind.formType)}
                      className="group hairline-t flex items-center justify-between gap-6 py-5 md:py-6"
                    >
                      <span className="flex items-baseline gap-5 md:gap-8">
                        <span className="label-caps w-7 shrink-0 tabular-nums text-champagne-deep">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span
                          className={clsx(
                            "display-md transition-[transform,color,font-style] duration-300 ease-luxe lg:group-hover:translate-x-3",
                            isActive ? "text-ink lg:translate-x-3 lg:italic" : "text-ink lg:text-ink/45",
                          )}
                        >
                          {kind.label}
                        </span>
                      </span>
                      {/* Mobile thumbnail */}
                      <span className="relative block h-[4.5rem] w-14 shrink-0 overflow-hidden lg:hidden">
                        <ImageSlot slot={`intro.${kind.id}`} locale={locale} sizes="56px" showBrief={false} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Reveal className="mt-14" delay={0.1}>
              <ButtonLink href={href}>{intro.cta}</ButtonLink>
            </Reveal>
          </div>

          {/* Desktop image stage */}
          <div className="relative hidden lg:col-span-6 lg:block xl:col-span-5 xl:col-start-8">
            <div className="sticky top-28">
              <MaskImage className="aspect-[4/5] w-full bg-stone">
                <AnimatePresence initial={false}>
                  <m.div
                    key={activeKind.id}
                    className="absolute inset-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    // The outgoing frame stays fully opaque until the new one has covered it,
                    // so the beige stage background never shows through mid-crossfade.
                    exit={{ opacity: 0, transition: { delay: 0.28, duration: 0.01 } }}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                  >
                    <IntroVisual kind={activeKind.id} locale={locale} sizes="(min-width:1280px) 35vw, 45vw" />
                  </m.div>
                </AnimatePresence>
              </MaskImage>
              <p className="label-caps mt-5 flex justify-between text-mute" aria-hidden="true">
                <span>{String(active + 1).padStart(2, "0")} / {String(intro.kinds.length).padStart(2, "0")}</span>
                <span>{activeKind.label}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
