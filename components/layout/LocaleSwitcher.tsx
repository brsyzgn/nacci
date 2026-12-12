"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { LOCALE_COOKIE, localeLabels, locales, type Locale } from "@/lib/i18n";

/** Hairline globe — drawn to match the thin strokes used across the site. */
function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <circle cx="12" cy="12" r="9.5" />
      <ellipse cx="12" cy="12" rx="4" ry="9.5" />
      <path d="M2.5 12h19M4 7h16M4 17h16" />
    </svg>
  );
}

export function LocaleSwitcher({
  locale,
  label,
  className,
  /** Show the full language names (English / Türkçe) instead of EN / TR. */
  showNames = false,
}: {
  locale: Locale;
  label: string;
  className?: string;
  showNames?: boolean;
}) {
  const pathname = usePathname() ?? `/${locale}`;
  const rest = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "";

  return (
    <nav aria-label={label} className={clsx("flex items-center gap-3 label-caps", className)}>
      <GlobeIcon className="h-[1.45em] w-[1.45em] shrink-0 opacity-70" />
      {locales.map((l, i) => {
        const active = l === locale;
        return (
          <span key={l} className="flex items-center gap-3">
            {i > 0 ? <span aria-hidden="true" className="h-3 w-px bg-current opacity-30" /> : null}
            <Link
              href={`/${l}${rest}`}
              hrefLang={l}
              lang={l}
              aria-label={localeLabels[l].name}
              aria-current={active ? "true" : undefined}
              onClick={() => {
                document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
              }}
              className={clsx(
                "relative py-1 transition-opacity duration-500",
                active ? "opacity-100" : "opacity-55 hover:opacity-100",
                // Active language carries a champagne hairline, not just lower opacity on the other.
                "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-champagne after:transition-transform after:duration-500",
                active ? "after:scale-x-100" : "after:scale-x-0",
              )}
            >
              {showNames ? localeLabels[l].name : localeLabels[l].short}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}
