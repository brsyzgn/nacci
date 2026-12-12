"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { darkHeroPaths, navTargets } from "@/data/navigation";
import { localizedHref, type Locale } from "@/lib/i18n";
import { ButtonLink } from "@/components/ui/Button";
import { Wordmark } from "@/components/ui/Wordmark";
import { LocaleSwitcher } from "./LocaleSwitcher";

interface HeaderProps {
  locale: Locale;
  nav: Dictionary["nav"];
  instagramUrl: string | null;
}

export function Header({ locale, nav, instagramUrl }: HeaderProps) {
  const pathname = usePathname() ?? "";
  const barePath = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";
  const darkHero = (darkHeroPaths as readonly string[]).includes(barePath);

  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setScrolled(window.scrollY > 32));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Close the menu on navigation.
  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(false));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  // Scroll lock + Escape + focus trap while the menu is open.
  const close = useCallback(() => {
    setOpen(false);
    toggleRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () => {
      const inMenu = Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [],
      );
      return toggleRef.current ? [toggleRef.current, ...inMenu] : inMenu;
    };
    const first = menuRef.current?.querySelector<HTMLElement>("a[href]");
    first?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const a = document.activeElement;
      if (e.shiftKey && a === items[0]) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && a === items[items.length - 1]) {
        e.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const solid = scrolled || !darkHero;
  const lightText = open || (darkHero && !scrolled);

  return (
    <>
      <header
        data-scrolled={scrolled}
        className={clsx(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,color,backdrop-filter] duration-700 ease-luxe",
          lightText ? "text-pearl" : "text-ink",
          !open && solid && "border-b border-ink/10 bg-pearl/95 backdrop-blur-xl backdrop-saturate-150",
          !open && !solid && "border-b border-transparent bg-transparent",
          open && "border-b border-transparent bg-transparent",
        )}
      >
        <div className="shell flex h-[var(--header-h)] items-center justify-between gap-8">
          <Link href={localizedHref(locale)} aria-label="Diamond&Luxury — home" className="shrink-0">
            <Wordmark />
          </Link>

          <nav aria-label={nav.label} className="hidden nav:block">
            <ul className="flex items-center gap-[clamp(1.1rem,1.7vw,2.5rem)]">
              {nav.items.map((item) => {
                const target = navTargets[item.id];
                const current = target === barePath;
                return (
                  <li key={item.id}>
                    <Link
                      href={localizedHref(locale, target)}
                      aria-current={current ? "page" : undefined}
                      className={clsx(
                        "label-caps link-line whitespace-nowrap text-[0.6875rem] tracking-[0.17em]",
                      )}
                      style={current ? { backgroundSize: "100% 1px", backgroundPosition: "0 100%" } : undefined}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-[clamp(1.1rem,1.7vw,2rem)]">
            <div className="hidden nav:block">
              <LocaleSwitcher locale={locale} label={nav.language} />
            </div>
            <div className="hidden nav:block">
              <ButtonLink
                href={localizedHref(locale, "/bespoke#begin")}
                size="sm"
                arrow={false}
                variant="outline"
                surface={lightText ? "dark" : "light"}
              >
                {nav.cta}
              </ButtonLink>
            </div>

            <button
              ref={toggleRef}
              type="button"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? nav.closeMenu : nav.menu}
              onClick={() => (open ? close() : setOpen(true))}
              className="group -mr-2 flex h-12 items-center gap-4 px-2 label-caps nav:hidden"
            >
              <span className="hidden xs:inline">{open ? nav.closeMenu : nav.menu}</span>
              <span aria-hidden="true" className="relative block h-3 w-8">
                <span
                  className={clsx(
                    "absolute left-0 h-px w-full bg-current transition-all duration-700 ease-luxe",
                    open ? "top-1/2 rotate-45" : "top-0",
                  )}
                />
                <span
                  className={clsx(
                    "absolute left-0 h-px bg-current transition-all duration-700 ease-luxe",
                    open ? "top-1/2 w-full -rotate-45" : "bottom-0 w-2/3 group-hover:w-full",
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open ? (
          <m.div
            ref={menuRef}
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label={nav.menu}
            data-tone="dark"
            className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-night text-pearl nav:hidden"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)", transition: { duration: 0.8, ease: [0.65, 0, 0.2, 1] } }}
            transition={{ duration: 1, ease: [0.65, 0, 0.2, 1] }}
          >
            <div className="shell flex min-h-full flex-col pb-10 pt-[calc(var(--header-h)+2rem)]">
              <ul className="flex flex-1 flex-col justify-center gap-1 py-6">
                {nav.items.map((item, i) => (
                  <m.li
                    key={item.id}
                    className="overflow-hidden"
                    initial={{ opacity: 0, y: 28 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: 0.28 + i * 0.055, duration: 1 } }}
                    exit={{ opacity: 0, transition: { duration: 0.2 } }}
                  >
                    <Link
                      href={localizedHref(locale, navTargets[item.id])}
                      className="group flex items-baseline gap-5 py-[0.35rem] sm:py-2"
                    >
                      <span className="label-caps w-6 shrink-0 text-champagne-soft/70 tabular-nums">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="font-serif text-[clamp(2rem,9vw,3.4rem)] font-light leading-[1.1] tracking-[-0.01em] transition-[letter-spacing,color] duration-700 ease-luxe group-hover:tracking-[0.01em] group-hover:text-champagne-soft group-focus-visible:text-champagne-soft">
                        {item.label}
                      </span>
                    </Link>
                  </m.li>
                ))}
              </ul>

              <m.div
                className="hairline-t flex flex-col gap-6 pt-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: 0.8, duration: 1 } }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              >
                <ButtonLink href={localizedHref(locale, "/bespoke#begin")} surface="dark" variant="solid" className="w-full">
                  {nav.cta}
                </ButtonLink>
                <div className="flex items-center justify-between">
                  <LocaleSwitcher locale={locale} label={nav.language} showNames />
                  {instagramUrl ? (
                    <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="label-caps link-line">
                      {nav.instagram}
                    </a>
                  ) : (
                    <span className="label-caps opacity-40">{nav.instagram}</span>
                  )}
                </div>
                <p className="font-serif text-lg font-light italic text-pearl/60">{nav.menuNote}</p>
              </m.div>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
