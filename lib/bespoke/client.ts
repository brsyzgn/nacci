"use client";

import { ACCEPTED_IMAGE_EXTENSIONS, ACCEPTED_IMAGE_MIME, LIMITS } from "./constants";

/** Client-side pre-check only — the server re-validates every file by magic bytes. */
export function isAcceptedImage(file: File): boolean {
  const type = file.type.toLowerCase();
  if ((ACCEPTED_IMAGE_MIME as readonly string[]).includes(type)) return true;
  const name = file.name.toLowerCase();
  // Some platforms report an empty MIME type for HEIC.
  return (ACCEPTED_IMAGE_EXTENSIONS as readonly string[]).some((ext) => name.endsWith(ext));
}

export const maxFileMb = LIMITS.maxFileBytes / (1024 * 1024);

export type SubmitResult =
  | { ok: true; reference: string }
  | { ok: false; code: string; status: number; fields?: Record<string, string>; file?: string | null };

export async function fetchFormToken(): Promise<string | null> {
  try {
    const res = await fetch("/api/bespoke", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok: boolean; token?: string };
    return data.ok && data.token ? data.token : null;
  } catch {
    return null;
  }
}

/** XHR (not fetch) so we can report real upload progress. */
export function submitBespoke(
  payload: Record<string, unknown>,
  files: File[],
  onProgress: (fraction: number) => void,
): Promise<SubmitResult> {
  return new Promise((resolve) => {
    const body = new FormData();
    body.append("payload", JSON.stringify(payload));
    for (const f of files) body.append("images", f, f.name);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/bespoke");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      const data = xhr.response as
        | { ok: true; reference: string }
        | { ok: false; code?: string; fields?: Record<string, string>; file?: string | null }
        | null;
      if (data && data.ok === true) return resolve({ ok: true, reference: data.reference });
      resolve({
        ok: false,
        status: xhr.status,
        code: (data && data.ok === false && data.code) || "server_error",
        fields: data && data.ok === false ? data.fields : undefined,
        file: data && data.ok === false ? data.file : undefined,
      });
    };
    xhr.onerror = () => resolve({ ok: false, status: 0, code: "network" });
    xhr.ontimeout = () => resolve({ ok: false, status: 0, code: "network" });
    xhr.timeout = 120_000;
    xhr.send(body);
  });
}
