"use client";

import { useId } from "react";
import { Disclose } from "./Disclose";
import type { Prefs } from "./labels";
import type { SelectionLines } from "./summary";

/**
 * A quiet preference summary — not a card. Only chosen things appear, and each
 * group can be reopened with one tap ("Değiştir"), so nothing needs undoing
 * through the wizard.
 */
export function SelectionSummary({
  lines,
  prefs,
  onEdit,
}: {
  lines: SelectionLines;
  prefs: Prefs;
  onEdit: (target: "metal" | "stone") => void;
}) {
  const id = useId();
  const open = lines.metal.length + lines.stone.length > 0;
  return (
    <Disclose open={open}>
      <section aria-labelledby={id} className="border-t border-ink/15 pt-8" aria-live="polite">
        <p id={id} className="label-caps mb-6 flex items-center gap-4 text-champagne-deep">
          <span aria-hidden="true" className="h-px w-8 bg-current opacity-60" />
          {prefs.summary.title}
        </p>
        <dl className="grid gap-x-12 gap-y-7 md:grid-cols-2">
          {lines.metal.length ? <Group term={prefs.summary.metal} lines={lines.metal} edit={prefs.summary.change} onEdit={() => onEdit("metal")} /> : null}
          {lines.stone.length ? <Group term={prefs.summary.stone} lines={lines.stone} edit={prefs.summary.change} onEdit={() => onEdit("stone")} /> : null}
        </dl>
        <p className="mt-8 max-w-xl text-[0.82rem] font-light leading-relaxed text-mute">{prefs.notice}</p>
      </section>
    </Disclose>
  );
}

function Group({ term, lines, edit, onEdit }: { term: string; lines: string[]; edit: string; onEdit: () => void }) {
  return (
    <div>
      <dt className="label-caps mb-2 flex items-baseline justify-between gap-4 text-mute">
        {term}
        <button
          type="button"
          onClick={onEdit}
          className="label-caps text-[0.6rem] text-mute underline-offset-4 outline-none transition-colors hover:text-ink hover:underline focus-visible:text-ink focus-visible:underline"
        >
          {edit}
        </button>
      </dt>
      <dd>
        {lines.map((line, i) => (
          <span
            key={`${i}-${line}`}
            className={i === 0 ? "block font-serif text-[1.5rem] font-light leading-snug" : "block text-[0.95rem] font-light leading-relaxed text-charcoal"}
          >
            {line}
          </span>
        ))}
      </dd>
    </div>
  );
}
