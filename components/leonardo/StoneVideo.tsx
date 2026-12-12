"use client";

import { useEffect, useRef, useState } from "react";

export const STONE_VIDEO_SRC = "/videos/leonardo-da-vinci-cut.mp4";
export const STONE_POSTER_SRC = "/images/gems/leonardo-diamond-poster.webp";

/** The clip is 151 frames at exactly 30 fps; frame 0 is the poster — the stone as the page first shows it. */
const FPS = 30;
/** Largest tilt, in degrees, when the cursor is at the edge of the screen. */
const TILT = 11;
/** How far the light drifts across the stone (% of its width) and how strong the glare gets. */
const GLARE_TRAVEL = 30;
const GLARE_MAX = 0.2;
/** A barely-there breath of light while nothing is moving: 0 → 8 % of the clip and back, every 14 s. */
const IDLE_DEPTH = 0.08;
const IDLE_PERIOD = 14;

interface StoneVideoProps {
  /** Fires once, when the first frame is on screen (or the poster has taken over). */
  onReady?: () => void;
  className?: string;
  /** The stone follows the cursor (tilt, glare, glints). Off, it only breathes. Default on. */
  interactive?: boolean;
}

/**
 * The Leonardo da Vinci Cut — always the same stone, in the form the page opens with.
 *
 * `public/videos/leonardo-da-vinci-cut.mp4` is a short, all-intra clip of the largest stone of the supplied
 * film (constant size, 151 frames). It never plays and never loops, so there is no seam and no second image:
 * the clip is only a strip of light on one and the same stone, and the cursor — or a very slow breath when
 * the cursor is still — chooses the frame. Frame 0 is the opening form and is where the stone always rests.
 *
 * With a mouse the stone also tilts toward the cursor in perspective, with a soft glare that follows it.
 * Everything is driven by one frame-rate-independent easing, so it glides and never chases, and the loop
 * only runs while the stone is on screen. Under `prefers-reduced-motion`, or if the clip cannot load,
 * the poster — the same stone, still — stays.
 */
export function StoneVideo({ onReady, className, interactive = true }: StoneVideoProps) {
  const body = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const glare = useRef<HTMLDivElement>(null);
  const ready = useRef(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const el = body.current;
    const vid = video.current;
    const gl = glare.current;
    if (!el || !vid || !gl) return;

    const announce = () => {
      if (ready.current) return;
      ready.current = true;
      onReady?.();
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      announce();
      return;
    }

    // A clip that never gets going must not hold the entrance back.
    const guard = window.setTimeout(announce, 2500);
    const onData = () => {
      window.clearTimeout(guard);
      announce();
    };
    const onFail = () => {
      window.clearTimeout(guard);
      setStill(true);
      announce();
    };
    vid.addEventListener("loadeddata", onData);
    vid.addEventListener("error", onFail);
    if (vid.readyState >= 2) onData();
    vid.pause();

    const mouse = interactive && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // --- state: where the pointer is (target) and where the stone is (eased) ---
    let tu = 0; // target, −1 … 1 across the screen, measured from the stone's centre
    let tv = 0;
    let tEngaged = 0; // 0 = nobody is steering, 1 = the cursor is
    let su = 0;
    let sv = 0;
    let sEngaged = 0;
    let sProg = 0;
    let lastFrame = -1;
    let visible = false;
    let raf = 0;
    let last = 0;
    let t0 = 0;

    const lastFrameIndex = () => Math.max(1, Math.round((vid.duration || 151 / FPS) * FPS) - 1);

    const tick = (now: number) => {
      raf = 0;
      if (!visible) return;
      if (!t0) t0 = now;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;

      // Frame-rate-independent easing: each value closes a fixed share of the gap per second.
      const ease = (rate: number) => 1 - Math.exp(-rate * dt);
      su += (tu - su) * ease(5.5);
      sv += (tv - sv) * ease(5.5);
      sEngaged += (tEngaged - sEngaged) * ease(3.2);

      // Which part of the strip of light: the cursor's distance from the stone, or the slow breath.
      const idle = IDLE_DEPTH * (0.5 - 0.5 * Math.cos(((now - t0) / 1000 / IDLE_PERIOD) * Math.PI * 2));
      const pointer = Math.min(1, Math.hypot(tu, tv));
      const target = sEngaged * pointer + (1 - sEngaged) * idle;
      sProg += (target - sProg) * ease(4.2);

      const end = lastFrameIndex();
      const frame = Math.max(0, Math.min(end, Math.round(sProg * end)));
      if (frame !== lastFrame && !vid.seeking && vid.readyState >= 2) {
        vid.currentTime = (frame + 0.5) / FPS;
        lastFrame = frame;
      }

      if (mouse) {
        const power = Math.hypot(su, sv);
        el.style.transform = `perspective(1000px) rotateX(${(-sv * TILT).toFixed(3)}deg) rotateY(${(su * TILT).toFixed(3)}deg) scale(${(1 + power * 0.012).toFixed(4)})`;
        gl.style.setProperty("--gx", `${(50 + su * GLARE_TRAVEL).toFixed(2)}%`);
        gl.style.setProperty("--gy", `${(50 + sv * GLARE_TRAVEL).toFixed(2)}%`);
        gl.style.opacity = (Math.min(1, power * 1.4) * GLARE_MAX * sEngaged).toFixed(4);
      }

      // The idle breath never stops while the stone is on screen, so the loop keeps going.
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const r = el.getBoundingClientRect();
      const reach = Math.max(window.innerWidth, window.innerHeight) * 0.5;
      tu = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / reach));
      tv = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / reach));
      tEngaged = 1;
    };
    const onLeave = () => {
      tu = 0;
      tv = 0;
      tEngaged = 0;
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: 0 },
    );
    io.observe(el);

    if (mouse) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    return () => {
      window.clearTimeout(guard);
      cancelAnimationFrame(raf);
      io.disconnect();
      vid.removeEventListener("loadeddata", onData);
      vid.removeEventListener("error", onFail);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [onReady, interactive]);

  return (
    <div className={className} style={{ aspectRatio: "1 / 1" }}>
      {/* The circle does the clipping and never moves. The tilt lives on the layer inside it:
          a 3D transform on the clipping element itself lets the frame's black background
          escape the rounding and show as a square behind the stone. */}
      <div className="h-full w-full overflow-hidden rounded-full">
      <div ref={body} className="relative h-full w-full" style={{ willChange: "transform" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {still ? <img src={STONE_POSTER_SRC} alt="" draggable={false} className="block h-full w-full scale-[1.025] object-cover" /> : null}
        <video
          ref={video}
          src={STONE_VIDEO_SRC}
          poster={STONE_POSTER_SRC}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          className="pointer-events-none block h-full w-full scale-[1.025] select-none object-cover"
          style={still ? { display: "none" } : undefined}
        />
        {/* The light the cursor carries across the stone — invisible at rest, so the opening form is untouched. */}
        <div
          ref={glare}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            opacity: 0,
            mixBlendMode: "soft-light",
            background:
              "radial-gradient(closest-side at var(--gx, 50%) var(--gy, 50%), #fff 0%, rgba(255,255,255,0.35) 45%, transparent 100%)",
          }}
        />
        </div>
      </div>
    </div>
  );
}
