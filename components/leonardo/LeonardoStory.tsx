import type { Dictionary } from "@/content/en";
import { StoryDiagram } from "./StoryDiagram";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal, RevealText } from "@/components/ui/Reveal";

/**
 * Second chapter — the technical story. Ivory, editorial, split:
 * narrative on the left, the construction (carried down from the hero) on the right.
 *
 * Copy: the headline is client-approved; everything else is the page's existing
 * honest placeholder. No historical or technical claim is invented here.
 */
export function LeonardoStory({ dict }: { dict: Dictionary }) {
  const l = dict.leonardo;
  const parts = Object.fromEntries(l.anatomy.parts.map((p) => [p.id, p.label])) as Record<string, string>;

  return (
    <section id="leo-story" data-tone="light" aria-labelledby="leo-story-title" className="leo-story shade-b text-ink">
      <div className="shell grid items-start gap-16 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6 lg:pt-6">
          <Eyebrow className="mb-8 text-champagne-deep">{l.story.eyebrow}</Eyebrow>
          <RevealText as="h2" id="leo-story-title" text={l.story.title} className="display-lg text-balance" />

          <div className="mt-14 max-w-xl md:mt-20">
            <Reveal delay={0.1}>
              <h3 className="label-caps mb-5 text-champagne-deep">{l.introLabel}</h3>
              <p className="display-md font-light italic text-ink/75">{l.introPlaceholder}</p>
            </Reveal>
            <Reveal delay={0.2} className="mt-12">
              <p className="flex gap-4 border border-dashed border-ink/25 p-5 text-sm font-light leading-relaxed text-ink/65">
                <span className="label-caps mt-0.5 shrink-0 text-champagne-deep">{dict.common.placeholder}</span>
                <span>{l.placeholderNotice}</span>
              </p>
            </Reveal>
          </div>
        </div>

        <div className="lg:col-span-6">
          <StoryDiagram
            label={l.story.diagramLabel}
            caption={`${l.story.figure.caption} — ${l.anatomy.notice}`}
            labels={{
              table: parts.table,
              crown: parts.crown,
              girdle: parts.girdle,
              pavilion: parts.pavilion,
              culet: parts.culet,
            }}
          />
        </div>
      </div>
    </section>
  );
}
