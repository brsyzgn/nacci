/** Layer 7 — a word and a hairline. No mouse icon, no bouncing arrow. */
export function LeonardoScrollIndicator({
  label,
  target,
  ariaLabel,
}: {
  label: string;
  target: string;
  ariaLabel: string;
}) {
  return (
    <a href={target} aria-label={ariaLabel} className="leo-scroll">
      <span className="leo-scroll-label">{label}</span>
      <span aria-hidden="true" className="leo-scroll-line" />
    </a>
  );
}
