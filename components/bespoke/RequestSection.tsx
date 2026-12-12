import type { Dictionary } from "@/content/en";
import type { Locale } from "@/lib/i18n";
import { BespokeRequestForm } from "@/components/forms/BespokeRequestForm";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal, RevealText } from "@/components/ui/Reveal";

/** "Tell us what you imagine." — the conversion heart of the site. */
export function RequestSection({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { request } = dict;
  return (
    <section aria-labelledby="request-title" className="section-y relative bg-ivory">
      <div className="shell">
        <div className="mb-16 grid gap-8 md:mb-24 lg:grid-cols-12">
          <div className="lg:col-span-9">
            <Eyebrow className="mb-10 text-champagne-deep">{request.eyebrow}</Eyebrow>
            <RevealText as="h2" id="request-title" text={request.title} className="display-xl text-balance" />
          </div>
          <Reveal className="lg:col-span-3 lg:self-end lg:pb-3" delay={0.3}>
            <p className="lead max-w-xs text-charcoal">{request.lead}</p>
          </Reveal>
        </div>
        {/*
          `#begin` points at the form itself, not the section: the section's top padding and
          the large heading would otherwise fill the first screen and push the step choices
          below the fold. Landing here shows the stepper and the first choices at once.
        */}
        <div id="begin">
          <BespokeRequestForm locale={locale} dict={dict} />
        </div>
      </div>
    </section>
  );
}
