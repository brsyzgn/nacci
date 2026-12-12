"use client";

import { useId } from "react";
import clsx from "clsx";

const icons: Record<string, React.ReactNode> = {
  ring: (
    <>
      <circle cx="24" cy="31" r="12" />
      <path d="M19 19l5-7 5 7" />
    </>
  ),
  "engagement-ring": (
    <>
      <circle cx="24" cy="32" r="11" />
      <path d="M18 17h12l3 5H15zM15 22l9 9 9-9M21 17l3 14 3-14" />
    </>
  ),
  "wedding-band": (
    <>
      <ellipse cx="24" cy="26" rx="14" ry="10" />
      <ellipse cx="24" cy="26" rx="9.5" ry="6" />
    </>
  ),
  necklace: (
    <>
      <path d="M7 10c1 18 8 24 17 24s16-6 17-24" />
      <path d="M24 34l-4 5 4 6 4-6z" />
    </>
  ),
  bracelet: (
    <>
      <ellipse cx="24" cy="26" rx="17" ry="11" />
      <ellipse cx="24" cy="26" rx="12.5" ry="7" />
      <circle cx="24" cy="15" r="2" />
    </>
  ),
  earrings: (
    <>
      <path d="M15 8v8M33 8v8" />
      <path d="M15 16l-4 7 4 11 4-11zM33 16l-4 7 4 11 4-11z" />
    </>
  ),
  "commemorative-coin": (
    <>
      <circle cx="24" cy="24" r="16" />
      <circle cx="24" cy="24" r="11.5" opacity=".55" />
      <path d="M24 16.5l2.2 5 5.3.5-4 3.6 1.2 5.2-4.7-2.8-4.7 2.8 1.2-5.2-4-3.6 5.3-.5z" />
    </>
  ),
  other: (
    <>
      <path d="M24 8v32M8 24h32" />
      <path d="M13 13l22 22M35 13L13 35" opacity=".45" />
    </>
  ),
};

/** Elegant visual selector (native radios underneath → free keyboard + AT support). */
export function PieceSelector({
  legend,
  options,
  value,
  onChange,
  error,
}: {
  legend: string;
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  error?: string;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 xl:grid-cols-4">
        {options.map((o, i) => (
          <label
            key={o.id}
            className={clsx(
              "group relative block cursor-pointer",
              // Final tile spans the row on odd counts so the grid stays composed.
              options.length % 2 === 1 && i === options.length - 1 && "col-span-2 sm:col-span-1",
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.id}
              checked={value === o.id}
              onChange={() => onChange(o.id)}
              className="peer sr-only"
            />
            <span
              className={clsx(
                "flex aspect-[5/4] flex-col items-center justify-between border border-ink/20 p-4 text-ink transition-[background-color,color,border-color] duration-700 ease-luxe sm:aspect-square",
                "group-hover:border-ink/60 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-pearl",
                "peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-champagne-deep",
              )}
            >
              <span className="label-caps self-start text-[0.6rem] tabular-nums opacity-55">
                {String(i + 1).padStart(2, "0")}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 48 48"
                className="h-12 w-12 transition-transform duration-1000 ease-luxe group-hover:scale-110 sm:h-14 sm:w-14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                {icons[o.id]}
              </svg>
              <span className="font-serif text-xl font-light leading-tight sm:text-2xl">{o.label}</span>
            </span>
          </label>
        ))}
      </div>
      {error ? (
        <p role="alert" className="mt-4 text-[0.8125rem] text-[#9a3b2e]">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
