import clsx from "clsx";

const sizes = {
  sm: "text-[0.8125rem] tracking-[0.34em] sm:text-[0.875rem]",
  /** Hero lock-up — the wordmark as the centrepiece of the first screen. */
  hero: "text-[clamp(1rem,min(2vw,3.2vh),1.75rem)] tracking-[0.44em]",
} as const;

/**
 * Typographic wordmark. Stand-in until the maison supplies its final logo
 * artwork (swap the contents for an SVG, keep the aria-label).
 */
export function Wordmark({ className, size = "sm" }: { className?: string; size?: keyof typeof sizes }) {
  return (
    <span
      aria-label="Diamond&Luxury"
      className={clsx(
        "inline-flex items-baseline whitespace-nowrap font-sans font-medium uppercase leading-none",
        sizes[size],
        className,
      )}
    >
      <span aria-hidden="true">Diamond</span>
      <span
        aria-hidden="true"
        className="mx-[0.35em] -translate-y-[0.04em] font-serif text-[1.5em] font-light normal-case italic tracking-normal text-champagne"
      >
        &amp;
      </span>
      <span aria-hidden="true">Luxury</span>
    </span>
  );
}
