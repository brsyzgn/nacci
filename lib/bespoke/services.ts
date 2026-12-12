import "server-only";
import { DevFileRepository, DevFileStorage } from "./adapters/dev-filesystem";
import { MemoryRateLimiter } from "./adapters/memory-rate-limiter";
import { ConsoleNotifier, ResendNotifier, UnconfiguredNotifier } from "./adapters/notifiers";
import type { Notifier, Services } from "./adapters/types";

export class NotConfiguredError extends Error {
  constructor(public readonly missing: string[]) {
    super(`Bespoke backend is not configured: ${missing.join(", ")}`);
    this.name = "NotConfiguredError";
  }
}

function buildNotifier(): Notifier {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = (process.env.NOTIFY_EMAIL_TO ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (key && from && to.length) return new ResendNotifier(key, from, to);
  return process.env.NODE_ENV === "production" ? new UnconfiguredNotifier() : new ConsoleNotifier();
}

let cached: Services | null = null;

/**
 * Service registry — the ONE place to wire real infrastructure.
 *
 * Development: local-disk repository + storage so the full flow can be tested.
 * Production: there is deliberately NO silent fallback. Until a real database
 * repository and object-storage adapter are registered below, submissions are
 * refused with 503 rather than pretending to succeed.
 *
 *   TODO(production): implement RequestRepository (Postgres/Prisma, etc.) and
 *   FileStorage (S3 / R2 / Vercel Blob, private bucket) and return them here.
 */
export function getServices(): Services {
  if (cached) return cached;

  if (process.env.NODE_ENV === "production") {
    // Replace this block once real adapters exist, e.g.:
    //   repository: new PrismaRequestRepository(prisma),
    //   storage: new S3FileStorage({ bucket: process.env.UPLOADS_BUCKET! }),
    throw new NotConfiguredError(["RequestRepository (database)", "FileStorage (object storage)"]);
  }

  cached = {
    repository: new DevFileRepository(),
    storage: new DevFileStorage(),
    notifier: buildNotifier(),
    rateLimiter: new MemoryRateLimiter(),
  };
  return cached;
}

/** Rate limiting and token signing must work (and fail closed) even before persistence exists. */
export function getRateLimiter() {
  return new MemoryRateLimiter();
}
