"use client";

import { useCallback, useRef } from "react";
import { fetchFormToken } from "@/lib/bespoke/client";

/**
 * Anti-spam token for /api/bespoke. Requested lazily on first interaction
 * (never on page view), reused until the server rejects it.
 */
export function useFormToken() {
  const token = useRef<string | null>(null);
  const pending = useRef<Promise<void> | null>(null);

  const ensure = useCallback((): Promise<void> => {
    if (token.current) return Promise.resolve();
    if (pending.current) return pending.current;
    pending.current = fetchFormToken().then((t) => {
      token.current = t;
      pending.current = null;
    });
    return pending.current;
  }, []);

  /** Resolves with a token, retrying once if the first request failed. */
  const get = useCallback(async (): Promise<string | null> => {
    await ensure();
    if (!token.current) token.current = await fetchFormToken();
    return token.current;
  }, [ensure]);

  /** Spent or rejected tokens must be renewed before another attempt. */
  const invalidate = useCallback(() => {
    token.current = null;
    void ensure();
  }, [ensure]);

  return { ensure, get, invalidate };
}
