import type { Dictionary } from "@/content/en";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal, RevealText } from "@/components/ui/Reveal";

/** "Sonrası çok basit." — three quiet steps: horizontal on desktop, a vertical timeline on mobile. */
export function ContactProcess({ dict }: { dict: Dictionary }) {
  const { process } = dict.contact;
  return (
    <section aria-labelledby="process-title" className="bg-pearl py-[clamp(5rem,10vw,9rem)]">
      <div className="shell">
        <Eyebrow className="mb-8 text-champagne-deep">{process.eyebrow}</Eyebrow>
        <RevealText
          as="h2"
          id="process-title"
          text={process.title}
          className="font-serif text-[clamp(1.9rem,3.3vw,3.1rem)] font-light leading-[1.08] tracking-[-0.012em] text-balance"
        />

        <ol className="mt-14 md:mt-20 md:grid md:grid-cols-3 md:gap-x-[clamp(2rem,4vw,5rem)]">
          {process.steps.map((step, i) => (
            <Reveal
              as="li"
              key={step.no}
              delay={i * 0.12}
              className="relative border-l border-champagne/60 pb-12 pl-8 last:pb-0 md:border-l-0 md:border-t md:pb-0 md:pl-0 md:pt-8"
            >
              <span
                aria-hidden="true"
                className="absolute -left-[3px] top-1.5 h-[5px] w-[5px] rounded-full bg-champagne md:-top-[3px] md:left-0"
              />
              <span className="font-serif text-2xl font-light italic text-champagne-deep">{step.no}</span>
              <h3 className="label-caps mt-4 text-ink">{step.title}</h3>
              <p className="mt-4 max-w-xs font-light leading-relaxed text-charcoal">{step.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
