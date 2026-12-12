"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Current year without making the whole footer dynamic (stable SSR value, correct on the client). */
export function CopyrightYear() {
  const year = useSyncExternalStore(
    subscribe,
    () => new Date().getFullYear(),
    () => 2026,
  );
  return <span suppressHydrationWarning>{year}</span>;
}
