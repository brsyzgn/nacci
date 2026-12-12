import Link from "next/link";
import { localizedHref, type Locale } from "@/lib/i18n";
import { Wordmark } from "@/components/ui/Wordmark";

/** Static header shell shown while the pathname-aware header streams in. */
export function HeaderFallback({ locale }: { locale: Locale }) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 text-ink">
      <div className="shell flex h-[var(--header-h)] items-center">
        <Link href={localizedHref(locale)} aria-label="Diamond&Luxury — home">
          <Wordmark />
        </Link>
      </div>
    </header>
  );
}
