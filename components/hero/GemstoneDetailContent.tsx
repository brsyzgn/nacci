"use client";

import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { localizedHref, type Locale } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import type { Gemstone } from "@/types/gemstones";
import { GemArt } from "./GemArt";
import { DETAIL_IMAGE } from "./gem-image";

export const TITLE_ID = "gem-card-title";

/** Large stone artwork: the detail master when supplied, otherwise the vector stand-in. */
export function GemImage({ gem, className }: { gem: Gemstone; className?: string }) {
  return (
    <div className={clsx("relative aspect-square", className)}>
      {gem.detailSrc ? (
        <Image
          src={gem.detailSrc}
          alt=""
          width={DETAIL_IMAGE.width}
          height={DETAIL_IMAGE.height}
          sizes={DETAIL_IMAGE.sizes}
          quality={DETAIL_IMAGE.quality}
          draggable={false}
          className="h-full w-full select-none object-contain"
        />
      ) : (
        <GemArt cut={gem.cut} material={gem.material} />
      )}
    </div>
  );
}

export function GemHeading({ gem, className }: { gem: Gemstone; className?: string }) {
  return (
    <div className={className}>
      <p className="label-caps text-champagne">{gem.copy.category}</p>
      <h2 id={TITLE_ID} className="mt-3 font-serif text-[2rem] font-light leading-[1.05] text-pearl sm:text-[2.35rem]">
        {gem.copy.name}
      </h2>
    </div>
  );
}

/** Property rows + editorial line + the "this is general information" note. */
export function GemFacts({ gem, gems }: { gem: Gemstone; gems: Dictionary["gems"] }) {
  return (
    <>
      <dl className="border-b border-pearl/12">
        {gem.copy.properties.map((p) => (
          <div key={p.label} className="flex items-baseline justify-between gap-6 border-t border-pearl/12 py-2.5">
            <dt className="label-caps shrink-0 text-[0.62rem] text-pearl/50">{p.label}</dt>
            <dd className="text-right text-[0.92rem] font-light text-pearl">{p.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 font-serif text-[1.12rem] font-light italic leading-snug text-pearl/85">
        {gem.copy.description}
      </p>
      <p className="mt-4 text-[0.72rem] font-light leading-relaxed text-pearl/45">{gems.general}</p>
    </>
  );
}

interface ActionsProps {
  locale: Locale;
  gem: Gemstone;
  gems: Dictionary["gems"];
  onCreate: () => void;
  onConsult: () => void;
}

/** Primary: carry the stone into the bespoke request. Secondary: talk to the maison. */
export function GemActions({ locale, gem, gems, onCreate, onConsult }: ActionsProps) {
  // The chosen stone travels to the contact page as plain URL state.
  const query = new URLSearchParams({ stone: gem.stone, detail: gem.copy.formLabel }).toString();
  return (
    <div className="flex flex-col gap-3">
      <Button surface="dark" variant="solid" size="md" onClick={onCreate} className="w-full">
        {gems.create}
      </Button>
      <Link
        href={`${localizedHref(locale, "/contact")}?${query}#appointment`}
        onClick={onConsult}
        className="label-caps self-center py-2 text-pearl/65 underline-offset-[6px] transition-colors duration-500 hover:text-pearl hover:underline focus-visible:text-pearl focus-visible:underline"
      >
        {gems.consult}
      </Link>
    </div>
  );
}

export function CloseButton({ label, onClick, className }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "label-caps flex min-h-11 items-center gap-3 px-1 text-pearl/65 transition-colors duration-500 hover:text-pearl focus-visible:text-pearl",
        className,
      )}
    >
      {label}
      <span aria-hidden="true" className="relative block h-3 w-3">
        <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-current" />
        <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-current" />
      </span>
    </button>
  );
}
