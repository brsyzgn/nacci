import Link from "next/link";
import type { Dictionary } from "@/content/en";
import { navTargets } from "@/data/navigation";
import { localizedHref, type Locale } from "@/lib/i18n";
import { site } from "@/lib/site";
import { Wordmark } from "@/components/ui/Wordmark";
import { CopyrightYear } from "./CopyrightYear";

export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { footer, nav, common } = dict;

  const contactRows: { label: string; value: string | null; href?: string }[] = [
    { label: footer.instagram, value: site.instagram ? site.instagram.replace(/^https?:\/\/(www\.)?/, "") : null, href: site.instagram ?? undefined },
    { label: dict.contact.details[0].label, value: site.contact.email, href: site.contact.email ? `mailto:${site.contact.email}` : undefined },
    { label: dict.contact.details[1].label, value: site.contact.phone, href: site.contact.phone ? `tel:${site.contact.phone}` : undefined },
  ];

  return (
    <footer data-tone="dark" className="relative bg-night text-pearl">
      <div className="shell pb-10 pt-24 md:pt-32">
        <div className="grid gap-16 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-5">
            <Wordmark className="text-[0.95rem]" />
            <p className="mt-8 max-w-sm font-serif text-2xl font-light italic leading-snug text-pearl/70">
              {footer.tagline}
            </p>
          </div>

          <nav aria-label={footer.navTitle} className="md:col-span-3">
            <h2 className="eyebrow mb-7 text-champagne-soft">{footer.navTitle}</h2>
            <ul className="space-y-3">
              {nav.items.map((item) => (
                <li key={item.id}>
                  <Link href={localizedHref(locale, navTargets[item.id])} className="link-line text-[0.95rem] font-light text-pearl/80 hover:text-pearl">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={localizedHref(locale, "/contact#appointment")} className="link-line text-[0.95rem] font-light text-pearl/80 hover:text-pearl">
                  {footer.appointment}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="md:col-span-2">
            <h2 className="eyebrow mb-7 text-champagne-soft">{footer.contactTitle}</h2>
            <ul className="space-y-3 text-[0.95rem] font-light">
              {contactRows.map((row) => (
                <li key={row.label}>
                  {row.value && row.href ? (
                    <a href={row.href} className="link-line text-pearl/80 hover:text-pearl" {...(row.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                      {row.label}
                    </a>
                  ) : (
                    <span className="text-pearl/40" title={common.toBeSupplied}>
                      {row.label} <span aria-hidden="true">—</span>
                      <span className="sr-only"> {common.toBeSupplied}</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label={footer.legalTitle} className="md:col-span-2">
            <h2 className="eyebrow mb-7 text-champagne-soft">{footer.legalTitle}</h2>
            <ul className="space-y-3 text-[0.95rem] font-light">
              {footer.legal.map((item) => (
                <li key={item.slug}>
                  <Link href={localizedHref(locale, `/legal/${item.slug}`)} className="link-line text-pearl/80 hover:text-pearl">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="hairline-t mt-20 flex flex-col gap-3 pt-8 text-[0.75rem] tracking-[0.08em] text-pearl/50 md:flex-row md:justify-between">
          <p>
            © <CopyrightYear /> Diamond&amp;Luxury. {footer.rights}
          </p>
          <p aria-hidden="true" className="font-serif text-base italic text-pearl/40">
            {dict.hero.titleLines.join(" ")}
          </p>
        </div>
      </div>
    </footer>
  );
}
