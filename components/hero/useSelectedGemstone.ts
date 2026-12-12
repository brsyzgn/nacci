"use client";

import { useCallback, useRef, useState } from "react";

/**
 * Which gemstone's card is open. The element that opened it is remembered so
 * focus can go back to it on close (keyboard users keep their place).
 */
export function useSelectedGemstone() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const returnFocusTo = useRef<HTMLElement | null>(null);

  const selectedRef = useRef<string | null>(null);

  const select = useCallback((id: string) => {
    // Remember the trigger only when the card is first opened; switching stones keeps the original.
    if (selectedRef.current === null) {
      returnFocusTo.current = document.querySelector<HTMLElement>(`[data-gem="${CSS.escape(id)}"]`);
    }
    selectedRef.current = id;
    setSelectedId(id);
  }, []);

  const close = useCallback((restoreFocus = true) => {
    selectedRef.current = null;
    setSelectedId(null);
    const target = returnFocusTo.current;
    returnFocusTo.current = null;
    if (restoreFocus && target) {
      // After the card unmounts, so its own focus handling can't steal it back.
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
  }, []);

  return { selectedId, select, close };
}
