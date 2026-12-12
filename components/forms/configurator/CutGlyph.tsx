/**
 * Fine-line silhouettes of the cuts, drawn as a gemmologist's plan view: the
 * girdle outline plus the table. Hairline strokes in `currentColor`, so they
 * take the selected / resting colour of their button.
 *
 * "leonardo" is the maison's signature cut: a round brilliant with the
 * pentagram of the Leonardo Da Vinci Cut page's golden construction. It is an
 * emblem, NOT a depiction of the cut's facet geometry (which has not been
 * supplied — see the Leonardo page).
 */
const PEARL = "M24 4.5C29.5 13 40 21 38.2 31.5 36.6 41 13.4 41 11.8 31.5 10 21 18.5 13 24 4.5Z";
const MARQUISE = "M24 3C38.5 13.5 38.5 34.5 24 45 9.5 34.5 9.5 13.5 24 3Z";

const star = (cx: number, cy: number, r: number) =>
  [0, 2, 4, 1, 3, 0]
    .map((k, i) => {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
      return `${i ? "L" : "M"}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
    })
    .join("");

export function CutGlyph({ cut, className }: { cut: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {cut === "round" && (
        <>
          <circle cx="24" cy="24" r="18" />
          <circle cx="24" cy="24" r="8.6" opacity=".7" />
          <path d="M24 6v9.4M24 32.6V42M6 24h9.4M32.6 24H42" opacity=".35" />
        </>
      )}
      {cut === "oval" && (
        <>
          <ellipse cx="24" cy="24" rx="13.5" ry="18.5" />
          <ellipse cx="24" cy="24" rx="6.4" ry="9.6" opacity=".7" />
          <path d="M24 5.5v8.9M24 33.6v8.9" opacity=".35" />
        </>
      )}
      {cut === "emerald" && (
        <>
          <path d="M16 5h16l7.5 7.5v23L32 43H16l-7.5-7.5v-23z" />
          <path d="M18.5 12h11l4.5 4.5v15L29.5 36h-11L14 31.5v-15z" opacity=".7" />
          <path d="M22 18h4v12h-4z" opacity=".35" />
        </>
      )}
      {cut === "cushion" && (
        <>
          <rect x="7.5" y="7.5" width="33" height="33" rx="9.5" />
          <rect x="16" y="16" width="16" height="16" rx="4.5" opacity=".7" />
          <path d="M24 7.5v8.5M24 32v8.5M7.5 24H16M32 24h8.5" opacity=".35" />
        </>
      )}
      {cut === "pear" && (
        <>
          <path d={PEARL} />
          <path d={PEARL} transform="translate(24 28) scale(.46) translate(-24 -26)" opacity=".7" />
        </>
      )}
      {cut === "marquise" && (
        <>
          <path d={MARQUISE} />
          <path d={MARQUISE} transform="translate(24 24) scale(.46) translate(-24 -24)" opacity=".7" />
        </>
      )}
      {cut === "princess" && (
        <>
          <rect x="8.5" y="8.5" width="31" height="31" />
          <rect x="17" y="17" width="14" height="14" opacity=".7" />
          <path d="M8.5 8.5L17 17M39.5 8.5L31 17M8.5 39.5L17 31M39.5 39.5L31 31" opacity=".35" />
        </>
      )}
      {cut === "radiant" && (
        <>
          <path d="M13.5 6.5h21l6 6v23l-6 6h-21l-6-6v-23z" />
          <path d="M18 14h12l3.5 3.5v13L30 34H18l-3.5-3.5v-13z" opacity=".7" />
          <path d="M13.5 6.5L18 14M34.5 6.5L30 14M13.5 41.5L18 34M34.5 41.5L30 34" opacity=".35" />
        </>
      )}
      {cut === "leonardo" && (
        <>
          <circle cx="24" cy="24" r="18" />
          <circle cx="24" cy="24" r="11.2" opacity=".5" />
          <path d={star(24, 24, 18)} opacity=".85" />
        </>
      )}
    </svg>
  );
}
