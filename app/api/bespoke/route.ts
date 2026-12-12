import { connection, NextResponse } from "next/server";
import { randomBytes, randomUUID } from "node:crypto";
import { clientKey, issueFormToken, verifyFormToken } from "@/lib/bespoke/antispam";
import { quoteCoin } from "@/lib/bespoke/coin-pricing";
import { LIMITS } from "@/lib/bespoke/constants";
import { sniffImage } from "@/lib/bespoke/file-sniff";
import { bespokeSchema, fieldErrors, ideaOrImageError } from "@/lib/bespoke/schema";
import { getRateLimiter, getServices, NotConfiguredError } from "@/lib/bespoke/services";
import type { BespokeReferenceImage, BespokeRequest } from "@/types/bespoke";

/**
 * POST /api/bespoke  — multipart/form-data
 *   payload: JSON string (validated with the shared zod schema)
 *   images:  0..N image files
 * GET  /api/bespoke  — issues a signed, time-stamped anti-spam token.
 *
 * Every response is `{ ok: boolean, ... }`. Secrets never reach the client.
 */
const NO_STORE = { "Cache-Control": "no-store" };

function json(body: Record<string, unknown>, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

function makeReference(): string {
  // Unambiguous alphabet (no 0/O/1/I).
  const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  const bytes = randomBytes(6);
  return `DL-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("")}`;
}

function safeOriginalName(name: string): string | null {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "").trim().slice(0, 120);
  return cleaned || null;
}

export async function GET(request: Request) {
  await connection();
  const limit = await getRateLimiter().check(`token:${clientKey(request.headers)}`, { limit: 30, windowMs: 10 * 60_000 });
  if (!limit.ok) return json({ ok: false, code: "rate_limited" }, 429, { "Retry-After": String(limit.retryAfterSec) });
  try {
    return json({ ok: true, token: issueFormToken() });
  } catch (error) {
    console.error("[bespoke] token error", error);
    return json({ ok: false, code: "not_configured" }, 503);
  }
}

export async function POST(request: Request) {
  await connection();

  // 1 — Cheap rejections first.
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    return json({ ok: false, code: "unsupported_media_type" }, 415);
  }
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > LIMITS.maxTotalBytes + LIMITS.bodyOverheadBytes) {
    return json({ ok: false, code: "payload_too_large" }, 413);
  }

  // 2 — Rate limiting (works before persistence is configured).
  const key = clientKey(request.headers);
  const limiter = getRateLimiter();
  const [burst, hourly] = await Promise.all([
    limiter.check(`submit-burst:${key}`, { limit: 2, windowMs: 2 * 60_000 }),
    limiter.check(`submit-hour:${key}`, { limit: 6, windowMs: 60 * 60_000 }),
  ]);
  if (!burst.ok || !hourly.ok) {
    const retry = Math.max(burst.retryAfterSec, hourly.retryAfterSec);
    return json({ ok: false, code: "rate_limited" }, 429, { "Retry-After": String(retry) });
  }

  // 3 — Refuse honestly when infrastructure is not wired (never fake success).
  let services;
  try {
    services = getServices();
  } catch (error) {
    if (error instanceof NotConfiguredError) {
      console.error(`[bespoke] ${error.message}`);
      return json({ ok: false, code: "not_configured" }, 503);
    }
    throw error;
  }

  // 4 — Parse.
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, code: "bad_request" }, 400);
  }

  const rawPayload = form.get("payload");
  if (typeof rawPayload !== "string" || rawPayload.length > 50_000) {
    return json({ ok: false, code: "bad_request" }, 400);
  }
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawPayload);
  } catch {
    return json({ ok: false, code: "bad_request" }, 400);
  }

  const parsed = bespokeSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return json({ ok: false, code: "validation", fields: fieldErrors(parsed.error.issues) }, 422);
  }
  const input = parsed.data;

  // 5 — Anti-spam: honeypot (silently discard) and signed token.
  if (input.company && input.company.trim() !== "") {
    console.warn("[bespoke] honeypot triggered — submission discarded");
    return json({ ok: true, reference: makeReference() });
  }
  const tokenState = (() => {
    try {
      return verifyFormToken(input.formToken);
    } catch {
      return "invalid" as const;
    }
  })();
  if (tokenState !== "ok") {
    return json({ ok: false, code: tokenState === "too_fast" ? "too_fast" : "invalid_token" }, 400);
  }

  // 6 — Files.
  const files = form.getAll("images").filter((v): v is File => v instanceof File && v.size > 0);
  if (files.length > LIMITS.maxFiles) return json({ ok: false, code: "too_many_files" }, 413);

  const total = files.reduce((n, f) => n + f.size, 0);
  if (total > LIMITS.maxTotalBytes) return json({ ok: false, code: "payload_too_large" }, 413);

  const business = ideaOrImageError(input.description, files.length);
  if (business) return json({ ok: false, code: "validation", fields: { description: business } }, 422);

  if (input.appointmentDate) {
    // Allow one day of slack for client time zones.
    const earliest = Date.now() - 24 * 60 * 60 * 1000;
    if (Date.parse(`${input.appointmentDate}T23:59:59Z`) < earliest) {
      return json({ ok: false, code: "validation", fields: { appointmentDate: "date" } }, 422);
    }
  }

  // Prices are always calculated here from the validated selection — the client's own figures are never trusted or stored.
  const coinQuote = input.coin ? quoteCoin(input.coin.size, input.coin.metal, input.coin.quantity) : null;
  if (input.coin && !coinQuote) return json({ ok: false, code: "validation", fields: { coin: "coinQuantity" } }, 422);
  const coinOrder = input.coin && coinQuote ? { ...input.coin, pricing: coinQuote } : null;

  const requestId = randomUUID();
  const now = new Date().toISOString();
  const prepared: { key: string; body: Uint8Array; mime: string; size: number; name: string | null }[] = [];

  for (const file of files) {
    if (file.size > LIMITS.maxFileBytes) return json({ ok: false, code: "file_too_large", file: safeOriginalName(file.name) }, 413);
    const body = new Uint8Array(await file.arrayBuffer());
    const kind = sniffImage(body);
    if (!kind) return json({ ok: false, code: "invalid_file", file: safeOriginalName(file.name) }, 415);
    // Server-generated key: the client's filename never touches the storage path.
    prepared.push({
      key: `${requestId}/${randomUUID()}.${kind.ext}`,
      body,
      mime: kind.mime,
      size: body.byteLength,
      name: safeOriginalName(file.name),
    });
  }

  // 7 — Persist: upload files, then the request; roll back uploads on failure.
  const uploaded: string[] = [];
  try {
    const images: BespokeReferenceImage[] = [];
    for (const p of prepared) {
      const stored = await services.storage.put({ key: p.key, body: p.body, contentType: p.mime });
      uploaded.push(p.key);
      images.push({
        id: randomUUID(),
        requestId,
        imageUrl: stored.url,
        contentType: p.mime,
        sizeBytes: p.size,
        originalName: p.name,
        createdAt: now,
      });
    }

    const record: BespokeRequest = {
      id: requestId,
      reference: makeReference(),
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      jewelryType: input.jewelryType,
      description: input.description,
      metalPreference: input.metalPreference ?? null,
      stonePreference: input.stonePreference ?? null,
      stoneDetail: input.stoneDetail ?? null,
      metalOptions: input.metalOptions,
      stoneOptions: input.stoneOptions,
      coin: coinOrder,
      budgetRange: input.budgetRange ?? null,
      contactPreference: input.contactPreference,
      appointmentDate: input.appointmentDate ?? null,
      appointmentTime: input.appointmentTime ?? null,
      note: input.note ?? null,
      locale: input.locale,
      consentAt: now,
      status: "new",
      createdAt: now,
      updatedAt: now,
    };

    await services.repository.create(record, images);

    // Notification must never fail the client's submission.
    services.notifier.newRequest(record, images).catch((error: unknown) => {
      console.error("[bespoke] notification failed", error);
    });

    return json({ ok: true, reference: record.reference }, 201);
  } catch (error) {
    console.error("[bespoke] persistence failed", error);
    await services.storage.remove(uploaded).catch(() => undefined);
    return json({ ok: false, code: "server_error" }, 500);
  }
}
