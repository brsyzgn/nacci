"use client";

import { useId } from "react";
import clsx from "clsx";
import { UNDECIDED, type FieldDef, type OptionDef } from "@/lib/bespoke/configurator";
import { CutGlyph } from "./CutGlyph";
import { Disclose } from "./Disclose";
import { fill, fieldLabel, optionLabel, type Prefs } from "./labels";

/**
 * The secondary configurator, rendered from configuration alone: give it a
 * list of fields and it draws each one in the style its `kind` asks for.
 * There is no per-stone or per-metal markup anywhere in here.
 *
 * Fields beyond `visibleCount` stay mounted but closed (inert), so the next
 * field eases in when its predecessor is answered.
 */
export function OptionFields({
  fields,
  visibleCount,
  selected,
  onToggle,
  prefs,
  numbered,
}: {
  fields: readonly FieldDef[];
  visibleCount: number;
  selected: Record<string, string>;
  onToggle: (fieldId: string, optionId: string) => void;
  prefs: Prefs;
  /** "01 — Kesim" prefixes, for multi-step configurators. */
  numbered?: boolean;
}) {
  return (
    <div>
      {fields.map((field, i) => (
        <Disclose key={field.id} open={i < visibleCount}>
          <FieldGroup
            field={field}
            index={numbered ? i + 1 : undefined}
            value={selected[field.id] ?? ""}
            onToggle={(opt) => onToggle(field.id, opt)}
            prefs={prefs}
          />
        </Disclose>
      ))}
    </div>
  );
}

function FieldGroup({
  field,
  index,
  value,
  onToggle,
  prefs,
}: {
  field: FieldDef;
  index?: number;
  value: string;
  onToggle: (optionId: string) => void;
  prefs: Prefs;
}) {
  const labelId = useId();
  const label = fieldLabel(prefs, field.id);
  const all: OptionDef[] = [...field.options];
  if (field.undecided !== false) all.push({ id: UNDECIDED });

  return (
    <div role="group" aria-labelledby={labelId} data-cfg-field={field.id} className="pb-7 pt-1">
      <p id={labelId} className="label-caps mb-4 flex items-center gap-3 text-mute">
        {index ? (
          <>
            <span className="tabular-nums text-champagne-deep">{String(index).padStart(2, "0")}</span>
            <span aria-hidden="true" className="h-px w-5 bg-current opacity-50" />
          </>
        ) : null}
        {label}
      </p>

      <div
        className={clsx(
          field.kind === "cut" && "grid grid-cols-3 gap-x-1 gap-y-3 sm:grid-cols-5 lg:grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))]",
          field.kind === "ruler" && "flex flex-wrap gap-x-1 gap-y-2",
          field.kind === "text" && "flex flex-wrap gap-x-7 gap-y-1",
        )}
      >
        {all.map((opt) => {
          const active = value === opt.id;
          const text = optionLabel(prefs, opt);
          const aria = fill(prefs.optionAria, { field: label, option: text });
          const undecided = opt.id === UNDECIDED;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              aria-label={aria}
              onClick={() => onToggle(opt.id)}
              className={clsx(
                "group/opt relative inline-flex min-h-11 outline-none transition-colors duration-500 ease-luxe",
                "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-champagne-deep",
                active ? "text-ink" : undecided ? "text-mute/80 hover:text-ink" : "text-ink/55 hover:text-ink",
                field.kind === "cut" && "flex-col items-center justify-start gap-2 px-1 py-2 text-center",
                field.kind === "ruler" && "min-w-[3.6rem] flex-col items-start px-3 pb-1 pt-3",
                field.kind === "text" && "items-center px-0.5 py-1.5",
              )}
            >
              {field.kind === "cut" && !undecided && (
                <CutGlyph
                  cut={opt.id}
                  className={clsx(
                    "h-11 w-11 transition-[transform,color] duration-500 ease-luxe lg:h-12 lg:w-12",
                    active ? "scale-105 text-champagne-deep" : opt.signature ? "text-champagne-deep/80" : "",
                    !active && "group-hover/opt:scale-105",
                  )}
                />
              )}

              {field.kind === "ruler" && (
                <span
                  aria-hidden="true"
                  className={clsx(
                    "absolute left-3 top-0 w-px origin-top bg-current transition-[height,background-color] duration-500 ease-luxe",
                    active ? "h-3 bg-champagne-deep" : "h-1.5 opacity-40 group-hover/opt:h-2.5",
                  )}
                />
              )}

              <span
                className={clsx(
                  field.kind === "ruler" && !undecided
                    ? "font-serif text-[1.55rem] font-light leading-none tabular-nums md:text-[1.8rem]"
                    : "text-[0.9rem] font-normal tracking-[0.02em]",
                  field.kind === "ruler" && undecided && "self-end pb-0.5",
                  field.kind === "cut" && "text-[0.74rem] leading-tight",
                  undecided && "italic",
                  opt.signature && "text-champagne-deep",
                )}
              >
                {text}
              </span>

              {/* Selected: a fine champagne underline. */}
              <span
                aria-hidden="true"
                className={clsx(
                  "absolute bottom-0 h-px origin-left bg-champagne-deep transition-transform duration-500 ease-luxe",
                  field.kind === "cut" ? "left-1/2 w-8 -translate-x-1/2" : field.kind === "ruler" ? "left-3 right-3" : "left-0.5 right-0.5",
                  active ? "scale-x-100" : "scale-x-0",
                )}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
