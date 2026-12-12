import type { Ref } from "react";

/**
 * The museum-style hover label: two lines, small caps, a hairline border.
 * One element serves every stone — `useGemstoneOrbit` fills its two lines and
 * moves it with the hovered stone (so it follows the stone as it orbits).
 * Never the browser's native tooltip; hidden from assistive tech because each
 * stone already carries a full aria-label.
 */
export function GemstoneTooltip({ tooltipRef }: { tooltipRef: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={tooltipRef}
      aria-hidden="true"
      data-visible="false"
      className="pointer-events-none absolute left-0 top-0 z-[200] whitespace-nowrap border border-champagne/35 bg-night/55 px-4 py-2.5 text-center opacity-0 backdrop-blur-[2px] transition-opacity duration-500 ease-luxe data-[visible=true]:opacity-100"
    >
      <span className="label-caps block text-[0.6rem] tracking-[0.34em] text-pearl" />
      <span className="mt-1 block font-sans text-[0.58rem] font-normal tracking-[0.26em] text-champagne-soft/80" />
    </div>
  );
}
