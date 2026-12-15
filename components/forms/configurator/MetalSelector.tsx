"use client";

import { useMemo } from "react";
import { MATERIALS } from "@/lib/bespoke/configurator";
import { ObjectRow, type ObjectItem } from "./ObjectRow";
import { fill, metalName, type Prefs } from "./labels";
import { METAL_VISUALS, metalPoster } from "./stage/visuals";
import type { StageConfig } from "./stage/useTileStage";

// Identical band, camera and light for every metal — only the material differs.
const STAGE: StageConfig = { kind: "ring", metals: MATERIALS.map((m) => METAL_VISUALS[m.id]) };

/** Five polished bands, one per metal, each turning slowly on its own axis. */
export function MetalSelector({
  prefs,
  value,
  onSelect,
  labelledBy,
  selectedRef,
}: {
  prefs: Prefs;
  value: string;
  onSelect: (id: string) => void;
  labelledBy: string;
  selectedRef?: (el: HTMLButtonElement | null) => void;
}) {
  const items = useMemo<ObjectItem[]>(
    () =>
      MATERIALS.map((m) => {
        const name = metalName(prefs, m.id);
        return { id: m.id, label: name, aria: fill(prefs.selectAria, { name }), poster: metalPoster(m.id) };
      }),
    [prefs],
  );
  return (
    <ObjectRow
      items={items}
      selectedId={value}
      onSelect={onSelect}
      stage={STAGE}
      labelledBy={labelledBy}
      copy={{ select: prefs.select, selected: prefs.selected, swipe: prefs.swipe }}
      selectedRef={selectedRef}
    />
  );
}
