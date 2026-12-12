import Image from "next/image";
import { getImageSlot } from "@/data/images";
import { site } from "@/lib/site";

/**
 * Layer 2 — the Renaissance portrait.
 *
 * The painting is supplied at NORMAL brightness through the `leonardo.portrait`
 * image slot (data/images.ts, brief in docs/IMAGE_ASSETS.md) and is art-directed
 * here, in CSS: darkened, slightly desaturated and warmed, then dissolved into
 * the room with a soft mask. It must read as subordinate to the diamond — the
 * face stays recognisable but never competes.
 *
 * Until a licensed scan is delivered the slot is empty: the hero shows the
 * geometry and the stone alone, and (with NEXT_PUBLIC_SHOW_IMAGE_BRIEFS=true)
 * the production brief. Nothing is faked.
 */
export function RenaissancePortrait() {
  const slot = getImageSlot("leonardo.portrait");

  if (!slot.src) {
    return (
      <div className="leo-portrait-empty">
        {site.showImageBriefs ? (
          <p className="label-caps absolute left-[var(--gutter)] top-1/2 hidden max-w-[15rem] -translate-y-1/2 text-[0.55rem] leading-relaxed tracking-[0.14em] text-pearl/30 lg:block">
            {slot.brief}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="leo-portrait-frame">
      <Image
        src={slot.src}
        alt=""
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 62vw"
        quality={slot.quality ?? 85}
        className="leo-portrait-img object-cover"
        style={{ objectPosition: slot.position }}
      />
    </div>
  );
}
