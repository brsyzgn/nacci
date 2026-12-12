import type { BespokeReferenceImage, BespokeRequest } from "@/types/bespoke";
import { coinSummaryLines } from "../coin";
import type { Notifier } from "./types";

const options = (m: Record<string, string>) =>
  Object.keys(m).length
    ? Object.entries(m)
        .map(([k, v]) => `${k}: ${v}`)
        .join(" · ")
    : "";

function summary(r: BespokeRequest, images: BespokeReferenceImage[]): string {
  return [
    `New bespoke request ${r.reference}`,
    ``,
    `Piece:       ${r.jewelryType}`,
    `Name:        ${r.firstName} ${r.lastName}`,
    `Email:       ${r.email}`,
    `Phone:       ${r.phone}`,
    `Contact via: ${r.contactPreference}`,
    `Preferred:   ${r.appointmentDate ?? "—"} ${r.appointmentTime ?? ""}`,
    `Metal:       ${r.metalPreference ?? "—"}${options(r.metalOptions ?? {}) ? ` (${options(r.metalOptions)})` : ""}`,
    `Stone:       ${r.stonePreference ?? "—"}${r.stoneDetail ? ` (${r.stoneDetail})` : ""}`,
    `Stone prefs: ${options(r.stoneOptions ?? {}) || "—"}  [preferences only — not confirmed stock]`,
    ...(r.coin ? [``, ...coinSummaryLines(r.coin).map((l) => `Coin:        ${l}`), ``] : []),
    `Budget:      ${r.budgetRange ?? "—"}`,
    `Locale:      ${r.locale}`,
    `Images:      ${images.length}`,
    ``,
    `Description:`,
    r.description || "—",
    ``,
    `Note:`,
    r.note ?? "—",
    ``,
    `(Image links are private storage keys — open them via the admin / signed URLs.)`,
  ].join("\n");
}

/** Development notifier: prints to the server console. */
export class ConsoleNotifier implements Notifier {
  async newRequest(request: BespokeRequest, images: BespokeReferenceImage[]) {
    console.info(`[bespoke] ${summary(request, images)}`);
  }
}

/**
 * Email notification through Resend's HTTP API (no SDK dependency).
 * Activated when RESEND_API_KEY, EMAIL_FROM and NOTIFY_EMAIL_TO are all set.
 * NOTE: written to the provider's documented API but NOT verified against a
 * live account in this repository — test it with your own credentials.
 */
export class ResendNotifier implements Notifier {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    private readonly to: string[],
  ) {}

  async newRequest(request: BespokeRequest, images: BespokeReferenceImage[]) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: this.from,
        to: this.to,
        reply_to: request.email,
        subject: `Bespoke request ${request.reference} — ${request.firstName} ${request.lastName}`,
        text: summary(request, images),
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) throw new Error(`Resend responded ${res.status}`);
  }
}

/** Used in production when no email provider is configured: log loudly, never crash a request. */
export class UnconfiguredNotifier implements Notifier {
  async newRequest(request: BespokeRequest) {
    console.warn(
      `[bespoke] Request ${request.reference} saved, but NO email notifier is configured (set RESEND_API_KEY, EMAIL_FROM, NOTIFY_EMAIL_TO).`,
    );
  }
}
