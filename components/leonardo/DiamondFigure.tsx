import clsx from "clsx";
import { StoneVideo } from "./StoneVideo";

/**
 * The single diamond "exhibit" of the home page: the Leonardo da Vinci Cut, filmed
 * turning on its own axis (see ./StoneVideo.tsx), with the soft champagne halo behind it.
 *
 * The stone fills ≈ 89% of the frame — `DiamondStage` lays its light sweep over exactly that circle.
 */
export function DiamondFigure({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={clsx("drift relative aspect-square", className)}>
      <div
        className="absolute -inset-[18%] rounded-full bg-[radial-gradient(closest-side,rgba(216,200,164,0.16),rgba(216,200,164,0.04)_60%,transparent)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-[5.4%]"
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      >
        <StoneVideo className="h-full w-full" />
      </div>
    </div>
  );
}
