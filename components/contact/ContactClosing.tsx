"use client";

import { m } from "framer-motion";
import type { Dictionary } from "@/content/en";
import { Button } from "@/components/ui/Button";
import { Wordmark } from "@/components/ui/Wordmark";

/** Takes the visitor back to the appointment form and puts the cursor in its first field. */
function focusAppointment() {
  const target = document.getElementById("appointment");
  if (!target) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  window.setTimeout(() => document.getElementById("ap-name")?.focus({ preventScroll: true }), calm ? 0 : 900);
}

/** Dark, quiet closing statement before the footer. */
export function ContactClosing({ dict }: { dict: Dictionary }) {
  const { closing } = dict.contact;
  return (
    <section
      data-tone="dark"
      aria-labelledby="closing-title"
      className="relative isolate overflow-hidden bg-night-soft py-[clamp(7rem,15vw,14rem)] text-pearl"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{ background: "radial-gradient(ellipse 50% 60% at 50% 40%, rgba(216,200,164,0.07), transparent 70%)" }}
      />
      <div className="shell flex flex-col items-center text-center">
        <m.span
          aria-hidden="true"
          className="mb-12 block h-16 w-px origin-top bg-champagne/60"
          initial={{ scaleY: 0 }}
          whileInView={{ scaleY: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.4 }}
        />
        <m.h2
          id="closing-title"
          className="font-serif text-[clamp(2.2rem,5.4vw,5rem)] font-light leading-[1.05] tracking-[-0.018em]"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "0px 0px -15% 0px" }}
          transition={{ duration: 1.3 }}
        >
          <span className="block">{closing.title[0]}</span>
          <span className="block italic text-champagne-soft">{closing.title[1]}</span>
        </m.h2>

        <m.div
          className="mt-14 flex flex-col items-center gap-3"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, delay: 0.3 }}
        >
          <Wordmark className="text-pearl/90" />
          <p className="label-caps text-[0.62rem] text-pearl/55">{closing.signature}</p>
        </m.div>

        <m.div
          className="mt-14"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, delay: 0.5 }}
        >
          <Button surface="dark" variant="outline" onClick={focusAppointment}>
            {closing.cta}
          </Button>
        </m.div>
      </div>
    </section>
  );
}
