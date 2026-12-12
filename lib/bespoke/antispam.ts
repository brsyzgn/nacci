import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { LIMITS } from "./constants";

/**
 * SPAM PROTECTION STRATEGY (layered, no third-party dependency):
 *  1. Honeypot field ("company") — bots fill it, humans never see it.
 *  2. Signed form token — issued when the form mounts, bound to a timestamp.
 *     A submission must arrive after a minimum fill time and before expiry,
 *     and the signature proves the server issued it.
 *  3. Per-client rate limiting (see adapters/memory-rate-limiter.ts).
 *  4. Strict server-side validation + magic-byte file checks.
 * For high-volume abuse add a challenge (Cloudflare Turnstile / hCaptcha) and
 * verify it in the route handler — see docs/BESPOKE_BACKEND.md.
 */
function secret(): string {
  const s = process.env.FORM_SIGNING_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") throw new Error("FORM_SIGNING_SECRET is not set (min 16 chars).");
  return "dev-only-insecure-signing-secret";
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function issueFormToken(): string {
  const payload = `${Date.now()}.${randomBytes(8).toString("hex")}`;
  return `${payload}.${sign(payload)}`;
}

export type TokenCheck = "ok" | "invalid" | "too_fast" | "expired";

export function verifyFormToken(token: string | undefined): TokenCheck {
  if (!token) return "invalid";
  const parts = token.split(".");
  if (parts.length !== 3) return "invalid";
  const [ts, nonce, sig] = parts;
  const expected = sign(`${ts}.${nonce}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "invalid";
  const age = Date.now() - Number(ts);
  if (!Number.isFinite(age) || age < 0) return "invalid";
  if (age < LIMITS.minFillMs) return "too_fast";
  if (age > LIMITS.maxTokenAgeMs) return "expired";
  return "ok";
}

/** Stable, non-reversible client key for rate limiting (raw IPs are never stored). */
export function clientKey(headers: Headers): string {
  const ip =
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown";
  return createHash("sha256").update(`${ip}|${secret()}`).digest("hex").slice(0, 32);
}
