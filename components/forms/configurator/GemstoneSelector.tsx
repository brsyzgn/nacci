"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { GEMSTONES } from "@/lib/bespoke/configurator";
import { ObjectRow, type ObjectItem } from "./ObjectRow";
import { fill, stoneName, type Prefs } from "./labels";
import { gemMaster, gemMotion } from "./stage/visuals";
import type { StageConfig } from "./stage/useTileStage";

// The homepage's own master photographs, each turning at its own pace.
const STAGE: StageConfig = {
  kind: "gem",
  gems: GEMSTONES.map((g) => ({ src: gemMaster(g), ...gemMotion(g.id) })),
};

/** Five stones as physical samples, plus a restrained text fallback for "other / undecided". */
export function GemstoneSelector({
  prefs,
  value,
  onSelect,
  labelledBy,
  selectedRef,
  otherRef,
}: {
  prefs: Prefs;
  value: string;
  onSelect: (id: string) => void;
  labelledBy: string;
  selectedRef?: (el: HTMLButtonElement | null) => void;
  otherRef?: (el: HTMLButtonElement | null) => void;
}) {
  const items = useMemo<ObjectItem[]>(
    () =>
      GEMSTONES.map((g) => {
        const name = stoneName(prefs, g.id);
        return { id: g.id, label: name, aria: fill(prefs.selectAria, { name }), poster: gemMaster(g) };
      }),
    [prefs],
  );
  const other = value === "other";
  return (
    <div>
      <ObjectRow
        items={items}
        selectedId={value === "other" ? "" : value}
        onSelect={onSelect}
        stage={STAGE}
        labelledBy={labelledBy}
        copy={{ select: prefs.select, selected: prefs.selected, swipe: prefs.swipe }}
        selectedRef={selectedRef}
      />
      <div className="mt-2 flex justify-center md:justify-start">
        <button
          ref={otherRef}
          type="button"
          aria-pressed={other}
          aria-label={fill(prefs.selectAria, { name: stoneName(prefs, "other") })}
          onClick={() => onSelect("other")}
          className={clsx(
            "label-caps group relative inline-flex min-h-11 items-center gap-3 outline-none transition-colors duration-500 ease-luxe",
            "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-champagne-deep",
            other ? "text-ink" : "text-mute hover:text-ink",
          )}
        >
          {other ? <span aria-hidden="true" className="h-1 w-1 rounded-full bg-champagne" /> : null}
          {stoneName(prefs, "other")}
          <span
            aria-hidden="true"
            className={clsx(
              "absolute inset-x-0 bottom-1.5 h-px origin-left bg-champagne-deep transition-transform duration-500 ease-luxe",
              other ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100 group-hover:bg-ink/30",
            )}
          />
        </button>
      </div>
    </div>
  );
}
