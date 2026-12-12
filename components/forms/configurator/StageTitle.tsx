import clsx from "clsx";

/** Numbered stage heading with a quiet, live "what you chose" line on the right. */
export function StageTitle({
  id,
  index,
  title,
  value,
  hint,
}: {
  id: string;
  index: string;
  title: string;
  value?: string;
  hint?: string;
}) {
  return (
    <div className="mb-3 md:mb-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
        <h4 id={id} className="label-caps flex items-center gap-3 text-ink">
          <span className="tabular-nums text-champagne-deep">{index}</span>
          <span aria-hidden="true" className="h-px w-8 bg-current opacity-50" />
          {title}
        </h4>
        <p
          aria-live="polite"
          className={clsx(
            "font-serif text-[1.15rem] font-light italic text-charcoal transition-opacity duration-700 ease-luxe",
            value ? "opacity-100" : "opacity-0",
          )}
        >
          {value || "\u00A0"}
        </p>
      </div>
      {hint ? <p className="mt-2 max-w-lg text-[0.9rem] font-light text-mute">{hint}</p> : null}
    </div>
  );
}
