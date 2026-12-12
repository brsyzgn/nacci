"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { localizedHref, type Locale } from "@/lib/i18n";
import { BESPOKE_STONE_EVENT, type BespokeStoneDetail } from "@/lib/bespoke/events";
import { submitBespoke } from "@/lib/bespoke/client";
import { STONES } from "@/lib/bespoke/constants";
import { bespokeSchema, fieldErrors, ideaOrImageError, todayIso } from "@/lib/bespoke/schema";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Wordmark } from "@/components/ui/Wordmark";
import type { UploadItem } from "@/components/forms/ImageUploader";
import { useFormToken } from "@/components/forms/useFormToken";
import { ChoiceGroup, DarkField } from "./fields";
import { InspirationUpload } from "./InspirationUpload";

interface Values {
  name: string;
  phone: string;
  email: string;
  meeting: string;
  piece: string;
  date: string;
  time: string;
  message: string;
  consent: boolean;
}

const initialValues: Values = {
  name: "",
  phone: "",
  email: "",
  meeting: "",
  piece: "",
  date: "",
  time: "",
  message: "",
  consent: false,
};

interface Stone {
  stone: string;
  detail: string;
}

type Status = "idle" | "submitting" | "success" | "error";
type ErrorKey = keyof Dictionary["contact"]["form"]["errors"];

/** Visible field ids, in reading order — used to focus the first problem. */
const FIELD_ORDER = ["name", "phone", "email", "meeting", "piece", "date", "message", "consent"] as const;
type FieldKey = (typeof FIELD_ORDER)[number];
const fieldId = (k: FieldKey) => `ap-${k}`;

/** Server/schema field → the form field it belongs to. */
const FIELD_MAP: Record<string, FieldKey> = {
  firstName: "name",
  lastName: "name",
  phone: "phone",
  email: "email",
  contactPreference: "meeting",
  jewelryType: "piece",
  appointmentDate: "date",
  description: "message",
  consent: "consent",
};

/** The stone chosen on the home page arrives as `?stone=<id>&detail=<label>`. Read-only, validated. */
function StoneFromUrl({ onStone }: { onStone: (s: Stone) => void }) {
  const params = useSearchParams();
  const stone = params.get("stone");
  const detail = params.get("detail");
  useEffect(() => {
    if (!stone || !(STONES as readonly string[]).includes(stone)) return;
    const clean = (detail ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 80);
    onStone({ stone, detail: clean });
  }, [stone, detail, onStone]);
  return null;
}

export function AppointmentForm({
  locale,
  dict,
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  /** Section intro (eyebrow, headline, copy) — replaced by the confirmation once the request is sent. */
  children: React.ReactNode;
}) {
  const t = dict.contact.form;
  const stoneLabels = dict.request.preferences.stones as Record<string, string>;

  const [values, setValues] = useState<Values>(initialValues);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [stone, setStone] = useState<Stone | null>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, ErrorKey>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState<number | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [serverError, setServerError] = useState<ErrorKey | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<UploadItem[]>([]);
  const token = useFormToken();

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Revoke object URLs on unmount.
  useEffect(
    () => () => {
      itemsRef.current.forEach((i) => URL.revokeObjectURL(i.previewUrl));
    },
    [],
  );

  // A stone chosen elsewhere on this page (same channel the home form listens to).
  useEffect(() => {
    const onStone = (e: Event) => {
      const d = (e as CustomEvent<BespokeStoneDetail>).detail;
      if (!d || !(STONES as readonly string[]).includes(d.stone)) return;
      setStone({ stone: d.stone, detail: d.detail.slice(0, 80) });
      void token.ensure();
    };
    window.addEventListener(BESPOKE_STONE_EVENT, onStone);
    return () => window.removeEventListener(BESPOKE_STONE_EVENT, onStone);
  }, [token]);

  const handleUrlStone = useCallback((s: Stone) => setStone(s), []);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    void token.ensure();
    setValues((s) => ({ ...s, [key]: value }));
    if (key in errors) setErrors((s) => ({ ...s, [key as FieldKey]: undefined }));
  };

  /** Split "Ad Soyad" for the shared schema: last word = surname, the rest = given names. */
  const splitName = (full: string) => {
    const parts = full.trim().split(/\s+/).filter(Boolean);
    return { first: parts.slice(0, -1).join(" "), last: parts.length > 1 ? parts[parts.length - 1] : "", ok: parts.length > 1 };
  };

  const toErrorKey = (field: FieldKey, code: string): ErrorKey => {
    switch (field) {
      case "name":
        return "name";
      case "phone":
        return "phone";
      case "email":
        return "email";
      case "meeting":
        return "meeting";
      case "piece":
        return "piece";
      case "date":
        return "date";
      case "consent":
        return "consent";
      case "message":
        return code === "ideaShort" ? "messageShort" : "message";
    }
  };

  const buildPayload = () => {
    const { first, last } = splitName(values.name);
    return {
      jewelryType: values.piece,
      description: values.message,
      stonePreference: stone?.stone ?? "",
      stoneDetail: stone?.detail ?? "",
      firstName: first,
      lastName: last,
      email: values.email,
      phone: values.phone,
      contactPreference: values.meeting,
      appointmentDate: values.date,
      appointmentTime: values.time,
      consent: values.consent,
      locale,
    };
  };

  const validate = (): Partial<Record<FieldKey, ErrorKey>> => {
    const out: Partial<Record<FieldKey, ErrorKey>> = {};
    const result = bespokeSchema.safeParse(buildPayload());
    if (!result.success) {
      for (const [field, code] of Object.entries(fieldErrors(result.error.issues))) {
        const key = FIELD_MAP[field];
        if (key && !out[key]) out[key] = toErrorKey(key, code);
      }
    }
    if (!splitName(values.name).ok) out.name = "name";
    const idea = ideaOrImageError(values.message, items.length);
    if (idea) out.message = idea === "ideaShort" ? "messageShort" : "message";
    if (values.date && values.date < todayIso()) out.date = "date";
    return out;
  };

  const focusFirst = (errs: Partial<Record<FieldKey, ErrorKey>>) => {
    const first = FIELD_ORDER.find((k) => errs[k]);
    if (!first) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(fieldId(first));
      const target = el?.matches("input,textarea,select,button") ? el : el?.querySelector<HTMLElement>("input,button");
      target?.focus();
    });
  };

  const submit = async () => {
    setServerError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirst(found);
      return;
    }

    setStatus("submitting");
    setProgress(items.length ? 0 : null);
    const formToken = await token.get();
    const result = await submitBespoke(
      { ...buildPayload(), company: honeypot.current?.value ?? "", formToken: formToken ?? undefined },
      items.map((i) => i.file),
      setProgress,
    );
    setProgress(null);

    if (result.ok) {
      items.forEach((i) => URL.revokeObjectURL(i.previewUrl));
      setItems([]);
      setReference(result.reference);
      setStatus("success");
      requestAnimationFrame(() => {
        rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        successRef.current?.focus({ preventScroll: true });
      });
      return;
    }

    if (result.code === "invalid_token" || result.code === "too_fast") token.invalidate();

    if (result.code === "validation" && result.fields) {
      const mapped: Partial<Record<FieldKey, ErrorKey>> = {};
      for (const [field, code] of Object.entries(result.fields)) {
        const key = FIELD_MAP[field];
        if (key && !mapped[key]) mapped[key] = toErrorKey(key, code);
      }
      setErrors(mapped);
      focusFirst(mapped);
      setServerError("summary");
    } else {
      const byCode: Record<string, ErrorKey> = {
        rate_limited: "rateLimited",
        not_configured: "notConfigured",
        network: "network",
        file_too_large: "file",
        invalid_file: "file",
        too_many_files: "file",
        payload_too_large: "file",
      };
      setServerError(byCode[result.code] ?? "generic");
    }
    setStatus("error");
  };

  const reset = () => {
    setValues(initialValues);
    setErrors({});
    setReference(null);
    setServerError(null);
    setStatus("idle");
  };

  const err = (k: FieldKey) => (errors[k] ? t.errors[errors[k] as ErrorKey] : undefined);
  const submitting = status === "submitting";
  const stoneText = stone ? stone.detail || stoneLabels[stone.stone] || stone.stone : null;

  // ---------- Confirmation ----------
  if (status === "success") {
    return (
      <div ref={rootRef} role="status" aria-live="polite" className="py-6 md:py-10">
        <Eyebrow className="mb-8 text-champagne-soft">{t.success.eyebrow}</Eyebrow>
        <m.h2
          ref={successRef}
          tabIndex={-1}
          className="font-serif text-[clamp(2.2rem,4.2vw,3.75rem)] font-light uppercase leading-[1.08] tracking-[0.02em] text-balance outline-none"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2 }}
        >
          {t.success.title}
        </m.h2>
        <m.p
          className="lead mt-8 max-w-md text-pearl/75"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 1.2 }}
        >
          {t.success.text}
        </m.p>
        {reference ? (
          <m.p
            className="mt-10 inline-flex items-center gap-5 border border-champagne-soft/35 px-6 py-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9, duration: 1.2 }}
          >
            <span className="label-caps text-pearl/55">{t.success.reference}</span>
            <span className="font-serif text-2xl tracking-[0.12em]">{reference}</span>
          </m.p>
        ) : null}
        <m.div
          className="mt-14 border-t border-pearl/15 pt-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 1.4 }}
        >
          <Wordmark className="text-pearl/90" />
          <div className="mt-8">
            <button type="button" onClick={reset} className="label-caps link-line min-h-11 text-pearl/70 hover:text-pearl">
              {t.success.again}
            </button>
          </div>
        </m.div>
      </div>
    );
  }

  // ---------- Form ----------
  return (
    <div ref={rootRef}>
      {children}

      <form
        noValidate
        aria-busy={submitting}
        onSubmit={(e) => {
          e.preventDefault();
          if (!submitting) void submit();
        }}
        onFocusCapture={() => void token.ensure()}
        className="relative mt-12 md:mt-14"
      >
        <Suspense fallback={null}>
          <StoneFromUrl onStone={handleUrlStone} />
        </Suspense>

        {/* Honeypot — invisible to people, irresistible to bots */}
        <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Company
            <input ref={honeypot} type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>

        {stoneText ? (
          <div className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-champagne-soft/30 py-4">
            <span className="label-caps text-champagne-soft">{t.selectedStone}</span>
            <span className="inline-flex min-h-11 items-center gap-4 border border-champagne-soft/50 pl-5 pr-1 font-serif text-[1.15rem] font-light">
              {stoneText}
              <button
                type="button"
                onClick={() => setStone(null)}
                aria-label={`${t.removeStone}: ${stoneText}`}
                className="grid h-9 w-9 place-items-center text-pearl/70 transition-colors duration-500 hover:text-pearl"
              >
                <svg aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1">
                  <path d="M1 1l10 10M11 1L1 11" />
                </svg>
              </button>
            </span>
          </div>
        ) : null}

        <div className="space-y-4">
          <DarkField id={fieldId("name")} label={t.name} error={err("name")}>
            {(aria) => (
              <input {...aria} type="text" autoComplete="name" value={values.name} onChange={(e) => set("name", e.target.value)} className="field-dark" />
            )}
          </DarkField>

          <div className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
            <DarkField id={fieldId("phone")} label={t.phone} error={err("phone")}>
              {(aria) => (
                <input {...aria} type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={(e) => set("phone", e.target.value)} className="field-dark" />
              )}
            </DarkField>
            <DarkField id={fieldId("email")} label={t.email} error={err("email")}>
              {(aria) => (
                <input {...aria} type="email" inputMode="email" autoComplete="email" value={values.email} onChange={(e) => set("email", e.target.value)} className="field-dark" />
              )}
            </DarkField>
          </div>

          <ChoiceGroup
            id={fieldId("meeting")}
            legend={t.meeting.label}
            options={t.meeting.options}
            value={values.meeting}
            onChange={(v) => set("meeting", v)}
            error={err("meeting")}
            className="pt-4"
          />

          <ChoiceGroup
            id={fieldId("piece")}
            legend={t.piece.label}
            options={t.piece.options}
            value={values.piece}
            onChange={(v) => set("piece", v)}
            error={err("piece")}
            className="pt-2"
          />

          <div className="grid gap-x-10 gap-y-6 pt-2 sm:grid-cols-2">
            <DarkField id={fieldId("date")} label={t.date} optionalLabel={t.optional} error={err("date")}>
              {(aria) => (
                <input {...aria} type="date" min={todayIso()} value={values.date} onChange={(e) => set("date", e.target.value)} className="field-dark" />
              )}
            </DarkField>
            <ChoiceGroup
              id="ap-time"
              legend={t.time.label}
              options={t.time.options}
              value={values.time}
              onChange={(v) => set("time", v)}
              optional
              optionalLabel={t.optional}
            />
          </div>

          <DarkField id={fieldId("message")} label={t.message} error={err("message")} className="pt-2">
            {(aria) => (
              <textarea
                {...aria}
                rows={4}
                maxLength={4000}
                value={values.message}
                onChange={(e) => set("message", e.target.value)}
                placeholder={t.messagePlaceholder}
                className="field-dark min-h-[7rem] resize-y"
              />
            )}
          </DarkField>
        </div>

        <div className="mt-10 border-t border-pearl/15 pt-10">
          <InspirationUpload copy={t.upload} optional={t.optional} items={items} onChange={setItems} progress={progress} disabled={submitting} />
        </div>

        <div className="mt-12">
          <label className="flex cursor-pointer items-start gap-4">
            <input
              id={fieldId("consent")}
              type="checkbox"
              checked={values.consent}
              onChange={(e) => set("consent", e.target.checked)}
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={errors.consent ? "ap-consent-err" : undefined}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="mt-1 grid h-5 w-5 shrink-0 place-items-center border border-pearl/45 transition-colors duration-500 peer-checked:border-pearl peer-checked:bg-pearl peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-champagne-soft [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"
            >
              <svg width="11" height="9" viewBox="0 0 11 9" fill="none" stroke="#14120f" strokeWidth="1.3">
                <path d="M1 4.5l3 3L10 1" />
              </svg>
            </span>
            <span className="text-[0.9rem] font-light leading-relaxed text-pearl/75">
              {t.consent}{" "}
              <Link href={localizedHref(locale, "/legal/privacy-policy")} target="_blank" className="link-line-static whitespace-nowrap text-pearl">
                {t.consentLinks.privacy}
              </Link>
              {" · "}
              <Link href={localizedHref(locale, "/legal/kvkk")} target="_blank" className="link-line-static whitespace-nowrap text-pearl">
                {t.consentLinks.kvkk}
              </Link>
            </span>
          </label>
          <p id="ap-consent-err" role={errors.consent ? "alert" : undefined} className="mt-2 min-h-[1.25rem] pl-9 text-[0.8125rem] text-[#e6a999]">
            {err("consent") ?? ""}
          </p>
        </div>

        <div aria-live="assertive" className="mt-6 min-h-[1.5rem]">
          {serverError ? (
            <p role="alert" className="border-l border-[#e6a999] pl-5 text-[0.9rem] text-[#f0c4b8]">
              {t.errors[serverError]}
            </p>
          ) : null}
        </div>

        <div className="mt-6">
          <Button type="submit" surface="dark" variant="solid" disabled={submitting} arrow={!submitting} className="w-full sm:w-auto">
            {submitting ? (
              <span className="inline-flex items-center gap-3">
                <span aria-hidden="true" className="relative inline-block h-3 w-3">
                  <span className="absolute inset-0 animate-spin rounded-full border border-current border-t-transparent" />
                </span>
                {progress !== null && items.length ? `${t.uploading} ${Math.round(progress * 100)}%` : t.submitting}
              </span>
            ) : status === "error" ? (
              t.retry
            ) : (
              t.submit
            )}
          </Button>
          <p className="mt-6 max-w-sm text-[0.8rem] font-light leading-relaxed text-pearl/50">{dict.contact.appointment.notice}</p>
        </div>

        {submitting && progress !== null ? (
          <div
            className="mt-6 h-px w-full bg-pearl/15"
            role="progressbar"
            aria-label={t.uploading}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <div className={clsx("h-full bg-champagne-soft transition-[width] duration-300")} style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        ) : null}
      </form>
    </div>
  );
}
