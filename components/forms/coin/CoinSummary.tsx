"use client";

import { forwardRef, useId } from "react";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import type { Locale } from "@/lib/i18n";
import type { CoinFormState } from "@/lib/bespoke/coin";
import { Disclose } from "../configurator/Disclose";
import { buildCoinSummary, type CoinCopy } from "./summary";

export type CoinStage = "size" | "metal" | "finish" | "box" | "quantity";

/**
 * "Hatıra Para Sipariş Özeti" — the same quiet summary the ring and earring
 * flow ends with: not a card, only what was chosen, each group reopened with
 * one tap ("Değiştir"). Beneath it, the figures the atelier supplied (unit die
 * fee, unit product price, box surcharge) and what follows from the quantity;
 * every price that is not in the project reads "determined by quote".
 */
export const CoinSummary = forwardRef<
  HTMLElement,
  {
    copy: CoinCopy;
    prefs: Dictionary["request"]["preferences"];
    locale: Locale;
    coin: CoinFormState;
    onEdit?: (stage: CoinStage) => void;
    compact?: boolean;
  }
>(function CoinSummary({ copy, prefs, locale, coin, onEdit, compact = false }, ref) {
  const id = useId();
  const s = buildCoinSummary(coin, copy, locale);
  const t = copy.summary;

  const groups: { key: CoinStage; term: string; lines: string[] }[] = [];
  if (s.size) groups.push({ key: "size", term: t.rows.size, lines: [s.size, `${t.rows.thickness} ${s.thickness}`] });
  if (s.metal) {
    const weight = s.weight ? [`${s.weight} · ${t.perPiece}${s.weightTotal ? ` · ${s.weightTotal}` : ""}`] : [];
    groups.push({ key: "metal", term: t.rows.metal, lines: [s.metal, ...weight] });
  }
  const options = [...s.finishes, ...s.accessories];
  if (options.length) groups.push({ key: "finish", term: copy.stages.finish.title, lines: options });
  if (s.box) groups.push({ key: "box", term: t.rows.box, lines: [s.box, `${copy.box.fee} ${s.boxFee}`] });
  if (s.quantity) groups.push({ key: "quantity", term: t.rows.quantity, lines: [s.quantity] });

  const open = groups.length > 0;

  return (
    <Disclose open={open}>
      <section
        ref={ref}
        aria-labelledby={id}
        aria-live="polite"
        className={clsx("scroll-mt-28 border-t border-ink/15", compact ? "pt-7" : "pt-8")}
      >
        <p id={id} className="label-caps mb-6 flex items-center gap-4 text-champagne-deep">
          <span aria-hidden="true" className="h-px w-8 bg-current opacity-60" />
          {t.title}
        </p>

        <dl className="grid gap-x-12 gap-y-7 md:grid-cols-2">
          {groups.map((g) => (
            <div key={g.key}>
              <dt className="label-caps mb-2 flex items-baseline justify-between gap-4 text-mute">
                {g.term}
                {onEdit ? (
                  <button
                    type="button"
                    onClick={() => onEdit(g.key)}
                    className="label-caps text-[0.6rem] text-mute underline-offset-4 outline-none transition-colors hover:text-ink hover:underline focus-visible:text-ink focus-visible:underline"
                  >
                    {prefs.summary.change}
                  </button>
                ) : null}
              </dt>
              <dd>
                {g.lines.map((line, i) => (
                  <span
                    key={`${i}-${line}`}
                    className={
                      i === 0
                        ? "block font-serif text-[1.5rem] font-light leading-snug"
                        : "block text-[0.95rem] font-light leading-relaxed text-charcoal"
                    }
                  >
                    {line}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>

        {s.unitProduct ? (
          <dl className="mt-10 border-t border-ink/10">
            <Row label={t.rows.die} hint={s.totalMold ? t.dieHint.replace("{total}", s.totalMold) : undefined}>
              {s.unitMold ? <Figure big>{s.unitMold}</Figure> : <Pending>{t.pending}</Pending>}
            </Row>
            <Row label={t.rows.original}>
              <Figure>{s.unitProduct}</Figure>
            </Row>
            <Row label={t.rows.production}>
              {s.totalProduct ? <Figure>{s.totalProduct}</Figure> : <Pending>{t.pending}</Pending>}
            </Row>
            <Row label={t.rows.extras} hint={t.extrasHint}>
              {s.boxFee ? (
                <span className="font-serif text-[1.3rem] font-light tabular-nums lining-nums">
                  {s.boxFee}
                  <span className="ml-2 text-[0.85rem] font-light text-mute">{s.box}</span>
                </span>
              ) : (
                <Quoted>{t.quoted}</Quoted>
              )}
            </Row>
            <Row label={t.rows.total} hint={t.totalHint}>
              {s.orderTotal ? <Figure big>{s.orderTotal}</Figure> : <Pending>{t.pending}</Pending>}
            </Row>
          </dl>
        ) : null}
      </section>
    </Disclose>
  );
});

function Row({
  label,
  hint,
  tag,
  children,
}: {
  label: string;
  hint?: string;
  tag?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-b border-ink/10 py-4">
      <dt className="label-caps flex items-baseline gap-3 text-mute">
        {label}
        {tag ? <span className="text-[0.58rem] text-champagne-deep">{tag}</span> : null}
      </dt>
      <dd className="min-w-0 flex-1 basis-56 text-right">
        {children}
        {hint ? <span className="mt-1.5 block text-[0.8rem] font-light leading-snug text-mute">{hint}</span> : null}
      </dd>
    </div>
  );
}

function Figure({ children, big = false }: { children: React.ReactNode; big?: boolean }) {
  return (
    <span
      className={clsx(
        "font-serif font-light tabular-nums lining-nums",
        big ? "text-[1.9rem] leading-none" : "text-[1.3rem]",
      )}
    >
      {children}
    </span>
  );
}

function Pending({ children }: { children: React.ReactNode }) {
  return <span className="text-[0.95rem] font-light italic text-mute">{children}</span>;
}

function Quoted({ children, big = false }: { children: React.ReactNode; big?: boolean }) {
  return (
    <span className={clsx("font-serif font-light italic text-champagne-deep", big ? "text-[1.4rem]" : "text-[1.1rem]")}>
      {children}
    </span>
  );
}
