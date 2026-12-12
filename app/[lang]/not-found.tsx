import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { defaultLocale } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";

/**
 * Rendered inside the [lang] layout. The locale isn't available to
 * not-found.tsx, so the default locale's copy is used; the Header/Footer
 * (already localised from the URL) frame it.
 */
export default async function NotFound() {
  const dict = await getDictionary(defaultLocale);
  return (
    <section className="grid min-h-[80svh] place-items-center bg-pearl px-[var(--gutter)] pb-24 pt-40 text-center">
      <div>
        <p className="eyebrow mb-8 text-champagne-deep">404</p>
        <h1 className="display-lg mx-auto mb-6 max-w-2xl text-balance">{dict.states.notFoundTitle}</h1>
        <p className="mx-auto mb-12 max-w-md font-light text-mute">{dict.states.notFoundText}</p>
        <ButtonLink href="/">{dict.common.backHome}</ButtonLink>
        <p className="sr-only">
          <Link href="/">Home</Link>
        </p>
      </div>
    </section>
  );
}
