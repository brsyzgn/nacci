"use client";

import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";

/**
 * One motion configuration for the whole site.
 * - LazyMotion keeps the animation runtime small (only the DOM feature set).
 * - reducedMotion="user" honours prefers-reduced-motion (transforms are disabled).
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 1.1, ease: [0.22, 0.8, 0.2, 1] }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
