import clsx from "clsx";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { FacetField } from "@/components/ui/FacetField";
import { Reveal, RevealText } from "@/components/ui/Reveal";

/** Opening of inner pages. `dark` = cinematic facet backdrop, `light` = quiet editorial. */
export function PageHeader({
  eyebrow,
  title,
  lead,
  tone = "light",
  seed = 41,
  children,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  tone?: "light" | "dark";
  seed?: number;
  children?: React.ReactNode;
}) {
  const dark = tone === "dark";
  return (
    <header
      data-tone={dark ? "dark" : undefined}
      className={clsx(
        "relative isolate overflow-hidden",
        dark && "warm-edge-b",
        dark ? "flex min-h-[78svh] items-end bg-night text-pearl" : "bg-pearl pt-[calc(var(--header-h)+clamp(5rem,10vw,9rem))]",
      )}
    >
      {dark ? (
        <>
          <div className="absolute inset-0 -z-20">
            <FacetField seed={seed} tone="dark" animated className="h-full w-full" />
          </div>
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-night/90 via-night/40 to-night/30" />
        </>
      ) : null}
      <div className={clsx("shell w-full", dark ? "pb-[clamp(3.5rem,8vw,7rem)] pt-40" : "pb-[clamp(3rem,6vw,5rem)]")}>
        <Eyebrow className={clsx("mb-10", dark ? "text-champagne-soft" : "text-champagne-deep")}>{eyebrow}</Eyebrow>
        <div className="grid gap-8 lg:grid-cols-12">
          <RevealText as="h1" text={title} immediate className="display-xl text-balance lg:col-span-9" />
          {lead ? (
            <Reveal className="lg:col-span-3 lg:self-end lg:pb-3" delay={0.5}>
              <p className={clsx("lead max-w-xs", dark ? "text-pearl/75" : "text-charcoal")}>{lead}</p>
            </Reveal>
          ) : null}
        </div>
        {children}
      </div>
    </header>
  );
}
