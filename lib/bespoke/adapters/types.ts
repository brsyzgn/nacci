import type { BespokeReferenceImage, BespokeRequest } from "@/types/bespoke";

/**
 * ADAPTER CONTRACTS
 * The route handler only talks to these interfaces. To go to production,
 * implement them against your real database / object storage / email provider
 * and register them in lib/bespoke/services.ts (see docs/BESPOKE_BACKEND.md).
 */
export interface RequestRepository {
  /** Persist the request and its image rows atomically (use a transaction). */
  create(request: BespokeRequest, images: BespokeReferenceImage[]): Promise<void>;
  // Admin-ready surface (not used by the public site yet):
  // list(filter), get(id), updateStatus(id, status), ...
}

export interface StoredFile {
  /** Opaque key/URL that goes into BespokeReferenceImage.imageUrl */
  url: string;
}

export interface FileStorage {
  put(args: { key: string; body: Uint8Array; contentType: string }): Promise<StoredFile>;
  /** Best-effort rollback if persisting the request fails after upload. */
  remove(keys: string[]): Promise<void>;
}

export interface Notifier {
  newRequest(request: BespokeRequest, images: BespokeReferenceImage[]): Promise<void>;
}

export interface RateLimitRule {
  limit: number;
  windowMs: number;
}

export interface RateLimiter {
  check(key: string, rule: RateLimitRule): Promise<{ ok: boolean; retryAfterSec: number }>;
}

export interface Services {
  repository: RequestRepository;
  storage: FileStorage;
  notifier: Notifier;
  rateLimiter: RateLimiter;
}
