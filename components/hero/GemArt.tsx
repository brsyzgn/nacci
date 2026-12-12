import type { GemCut, GemMaterial } from "@/types/gemstones";
import { PALETTES, facetColour, getGemShape } from "./gem-geometry";

/**
 * Vector stand-in for a gemstone photograph (used until real transparent
 * assets are supplied — see data/gemstones.ts). Static: all motion, depth and
 * lighting is applied to the wrapper by the orbit, so this never re-rasterises.
 */
export function GemArt({ cut, material }: { cut: GemCut; material: GemMaterial }) {
  const shape = getGemShape(cut);
  const palette = PALETTES[material];
  const [gx, gy] = shape.glint;

  return (
    <svg
      viewBox="-1.08 -1.08 2.16 2.16"
      className="block h-full w-full overflow-visible"
      aria-hidden="true"
      focusable="false"
    >
      <g strokeLinejoin="round" strokeWidth={0.011} stroke={palette.edge}>
        {shape.facets.map((facet, i) => (
          <polygon
            key={i}
            points={facet.points}
            fill={facetColour(palette, facet.tone)}
            fillOpacity={0.96}
          />
        ))}
      </g>
      {palette.sparkle ? (
        <path
          transform={`translate(${gx} ${gy}) scale(0.2)`}
          d="M0 -1 L.13 -.13 L1 0 L.13 .13 L0 1 L-.13 .13 L-1 0 L-.13 -.13Z"
          fill="#fff"
          fillOpacity={0.78}
        />
      ) : null}
    </svg>
  );
}
