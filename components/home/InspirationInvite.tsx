import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { localizedHref, type Locale } from "@/lib/i18n";
import { JourneyVisual, type VisualKind } from "@/components/bespoke/JourneyVisual";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { MaskImage, Reveal, RevealText } from "@/components/ui/Reveal";

/** Which visual each transformation moment shows (order = dictionary order). */
const momentKinds: VisualKind[] = ["inspiration", "sketch", "cad", "reveal"];

/**
 * Frame geometry per moment. Mobile: alternating widths in one column, so the
 * story reads as a vertical editorial page. lg: four frames, staggered like a
 * film strip — never a row of equal cards.
 */
const frames = [
  { box: "w-[80%] md:w-full", aspect: "aspect-[4/5]", lg: "lg:mt-0" },
  { box: "ml-auto w-[68%] md:w-full", aspect: "aspect-[3/4]", lg: "lg:mt-20" },
  { box: "w-[72%] md:w-full", aspect: "aspect-[3/4]", lg: "lg:mt-8" },
  { box: "ml-auto w-[84%] md:w-full", aspect: "aspect-[4/5]", lg: "lg:mt-32" },
] as const;

/**
 * The invitation that sits right after the bespoke introduction. It does NOT
 * implement uploading — it leads into the existing request flow (`#begin`) —
 * and shows what happens to a reference: reference → sketch → CAD → piece.
 */
export function InspirationInvite({
  locale,
  dict,
  href,
}: {
  locale: Locale;
  dict: Dictionary;
  /** Destination of the CTA. Defaults to the request section on the homepage. */
  href?: string;
}) {
  const { invite } = dict;
  const { transform } = invite;
  const target = href ?? localizedHref(locale, "/#begin");

  return (
    <section id="inspiration" aria-labelledby="invite-title" className="section-y relative bg-ivory">
      <div className="shell">
        {/* Invitation */}
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-6">
            <Eyebrow className="mb-10 text-champagne-deep">{invite.eyebrow}</Eyebrow>
            <RevealText as="h2" id="invite-title" text={invite.title} className="display-xl text-balance" />
            <Reveal delay={0.3} className="mt-10 max-w-md">
              <p className="lead text-charcoal">{invite.lead}</p>
            </Reveal>
            <Reveal delay={0.4} className="mt-12 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              <ButtonLink href={target}>{invite.cta}</ButtonLink>
              <p className="font-serif text-xl font-light italic text-mute">{invite.note}</p>
            </Reveal>
          </div>

          <div className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <Reveal delay={0.2}>
              <p className="label-caps mb-6 text-mute">{invite.broughtLabel}</p>
              <ul className="hairline-b">
                {invite.brought.map((item, i) => (
                  <li key={item} className="hairline-t flex items-baseline gap-5 py-4">
                    <span className="label-caps w-7 shrink-0 tabular-nums text-champagne-deep">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="font-serif text-xl font-light md:text-2xl">{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>

        {/* Transformation */}
        <div className="mt-[clamp(6rem,12vw,12rem)]">
          <div className="mb-14 grid gap-6 md:mb-20 lg:grid-cols-12">
            <Eyebrow className="text-champagne-deep lg:col-span-3">{transform.eyebrow}</Eyebrow>
            <RevealText as="h3" text={transform.title} className="display-lg text-balance lg:col-span-9" />
          </div>

          <ol className="grid gap-x-8 gap-y-16 md:grid-cols-2 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-0">
            {transform.moments.map((moment, i) => (
              <li key={moment.id} className={clsx(frames[i].lg)}>
                <MaskImage
                  className={clsx("bg-night", frames[i].box, frames[i].aspect)}
                  delay={i * 0.1}
                  from={i % 2 ? "top" : "bottom"}
                >
                  <JourneyVisual kind={momentKinds[i]} locale={locale} sizes="(min-width:1024px) 22vw, (min-width:768px) 45vw, 80vw" />
                </MaskImage>
                <div className={clsx("mt-5", frames[i].box)}>
                  <p className="hairline-t label-caps flex items-baseline justify-between gap-4 pt-4 text-mute">
                    <span>
                      <span className="mr-3 tabular-nums text-champagne-deep">{moment.no}</span>
                      <span className="text-ink">{moment.label}</span>
                    </span>
                  </p>
                  <p className="mt-2 font-serif text-lg font-light italic text-charcoal">{moment.caption}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
