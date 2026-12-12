"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StoneVideo } from "./StoneVideo";

type Status = "loading" | "ready";

/**
 * The exhibit stone — the Leonardo da Vinci Cut, filmed turning slowly on its own axis
 * (see ./StoneVideo.tsx). The entrance (opacity 0 → 1, scale .82 → 1) is timed from the page's start:
 * never earlier than 0.3 s (the headline is already rising), and as soon as the first frame is ready after that.
 */
export function LeonardoDiamond({ label, className }: { label: string; className?: string }) {
  const [status, setStatus] = useState<Status>("loading");
  const [delay, setDelay] = useState(0);
  const mounted = useRef(0);

  useEffect(() => {
    mounted.current = performance.now();
  }, []);

  const onReady = useCallback(() => {
    setDelay(Math.max(0, 0.3 - (performance.now() - mounted.current) / 1000));
    setStatus("ready");
  }, []);

  return (
    <div
      role="img"
      aria-label={label}
      data-state={status}
      className={className}
      style={{ "--leo-delay": `${delay.toFixed(2)}s` } as React.CSSProperties}
    >
      {/* ≈ 90% of the stage — the same presence the faceted form had. */}
      <div className="absolute inset-[6.5%]">
        <StoneVideo onReady={onReady} className="h-full w-full" />
      </div>
    </div>
  );
}
