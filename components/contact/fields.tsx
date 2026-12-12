"use client";

import { useId } from "react";
import clsx from "clsx";

export interface Option {
  id: string;
  label: string;
}

/** Underline field on a dark surface: the label strengthens while the field has focus. */
export function DarkField({
  id,
  label,
  error,
  optionalLabel,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  optionalLabel?: string;
  className?: string;
  children: (aria: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const errId = `${id}-err`;
  return (
    <div className={clsx("group/field", className)}>
      <label
        htmlFor={id}
        className="label-caps mb-0.5 flex items-baseline justify-between gap-4 text-pearl/60 transition-colors duration-500 group-focus-within/field:text-pearl"
      >
        <span>{label}</span>
        {optionalLabel ? <span className="text-[0.6rem] opacity-80">{optionalLabel}</span> : null}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error ? errId : undefined })}
      <p id={errId} role={error ? "alert" : undefined} className="mt-2 min-h-[1.25rem] text-[0.8125rem] text-[#e6a999]">
        {error ?? ""}
      </p>
    </div>
  );
}

const chip =
  "inline-flex min-h-11 items-center border px-4 py-2 text-[0.88rem] font-normal tracking-[0.02em] transition-[background-color,color,border-color] duration-500 ease-luxe";
const chipIdle = "border-pearl/25 text-pearl/80 hover:border-pearl/60 hover:text-pearl";
const chipActive = "border-pearl bg-pearl text-ink";

/**
 * Single choice. Required groups use real radios (arrow-key navigation);
 * optional groups use toggle buttons so a choice can be taken back.
 */
export function ChoiceGroup({
  id,
  legend,
  options,
  value,
  onChange,
  error,
  optional,
  optionalLabel,
  className,
}: {
  id: string;
  legend: string;
  options: Option[];
  value: string;
  onChange: (id: string) => void;
  error?: string;
  optional?: boolean;
  optionalLabel?: string;
  className?: string;
}) {
  const name = useId();
  const errId = `${id}-err`;
  return (
    <fieldset
      id={id}
      className={clsx("min-w-0", className)}
      aria-describedby={error ? errId : undefined}
    >
      <legend className="label-caps mb-4 flex w-full items-baseline justify-between gap-4 text-pearl/60">
        <span>{legend}</span>
        {optional && optionalLabel ? <span className="text-[0.6rem] opacity-80">{optionalLabel}</span> : null}
      </legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((o) => {
          const active = value === o.id;
          if (optional) {
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(active ? "" : o.id)}
                className={clsx(chip, active ? chipActive : chipIdle)}
              >
                {o.label}
              </button>
            );
          }
          return (
            <label key={o.id} className="relative cursor-pointer">
              <input
                type="radio"
                name={name}
                value={o.id}
                checked={active}
                onChange={() => onChange(o.id)}
                className="peer sr-only"
              />
              <span
                className={clsx(
                  chip,
                  active ? chipActive : chipIdle,
                  "peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-champagne-soft",
                )}
              >
                {o.label}
              </span>
            </label>
          );
        })}
      </div>
      <p id={errId} role={error ? "alert" : undefined} className="mt-2 min-h-[1.25rem] text-[0.8125rem] text-[#e6a999]">
        {error ?? ""}
      </p>
    </fieldset>
  );
}
