"use client";

import clsx from "clsx";

export interface ChipOption {
  id: string;
  label: string;
  /** Optional swatch colour (e.g. metals). */
  swatch?: string;
}

/**
 * Single-choice chips built from toggle buttons (aria-pressed). Pressing the
 * active chip clears it, so optional preferences never feel mandatory.
 */
export function ChoiceChips({
  label,
  options,
  value,
  onChange,
  allowClear = true,
  error,
  labelId,
}: {
  label: string;
  options: ChipOption[];
  value: string;
  onChange: (id: string) => void;
  allowClear?: boolean;
  error?: string;
  labelId: string;
}) {
  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="label-caps mb-4 text-mute">
        {label}
      </p>
      <div className="flex flex-wrap gap-2.5">
        {options.map((o) => {
          const active = value === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active && allowClear ? "" : o.id)}
              className={clsx(
                "group inline-flex min-h-[2.9rem] items-center gap-3 border px-5 py-2 text-[0.9rem] font-normal tracking-[0.02em] transition-[background-color,color,border-color] duration-500 ease-luxe",
                active
                  ? "border-ink bg-ink text-pearl"
                  : "border-ink/25 text-ink hover:border-ink/70",
              )}
            >
              {o.swatch ? (
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-full ring-1 ring-ink/20"
                  style={{ background: o.swatch }}
                />
              ) : null}
              {o.label}
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-[0.8125rem] text-[#9a3b2e]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
