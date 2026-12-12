"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import clsx from "clsx";
import type { Dictionary } from "@/content/en";
import { localizedHref, type Locale } from "@/lib/i18n";
import {
  BESPOKE_SELECT_EVENT,
  BESPOKE_STONE_EVENT,
  type BespokeSelectDetail,
  type BespokeStoneDetail,
} from "@/lib/bespoke/events";
import { fetchFormToken, submitBespoke } from "@/lib/bespoke/client";
import { JEWELRY_TYPES, STONES } from "@/lib/bespoke/constants";
import { pruneOptions } from "@/lib/bespoke/configurator";
import { coinPayload, emptyCoin, type CoinFormState } from "@/lib/bespoke/coin";
import {
  bespokeSchema,
  fieldErrors,
  ideaOrImageError,
  stepFields,
  todayIso,
  type BespokeFormValues,
  type StepId,
} from "@/lib/bespoke/schema";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { RevealText } from "@/components/ui/Reveal";
import { ChoiceChips } from "./ChoiceChips";
import { MaterialAndStoneStep } from "./configurator/MaterialAndStoneStep";
import { CoinConfigurator } from "./coin/CoinConfigurator";
import { CoinSummary } from "./coin/CoinSummary";
import { FormField } from "./FormField";
import { ImageUploader, type UploadItem } from "./ImageUploader";
import { PieceSelector } from "./PieceSelector";

const STEP_ORDER: StepId[] = ["type", "inspiration", "idea", "preferences", "appointment"];
/** The coin goes through the same steps, but its configurator (size, metal, finish, box, quantity) comes first; then the design is shared and described. */
const COIN_STEP_ORDER: StepId[] = ["type", "preferences", "inspiration", "idea", "appointment"];
const OPTIONAL_STEPS: StepId[] = ["inspiration", "preferences"];
const COIN = "commemorative-coin";

/** Wire shape: the coin order travels only with a coin; a coin ignores the metal / stone preferences. */
function toWire(v: BespokeFormValues) {
  if (v.jewelryType !== COIN) return { ...v, coin: undefined };
  return {
    ...v,
    metalPreference: "",
    stonePreference: "",
    stoneDetail: "",
    metalOptions: {},
    stoneOptions: {},
    budgetRange: "",
    coin: coinPayload(v.coin),
  };
}

const initialValues: BespokeFormValues = {
  jewelryType: "",
  description: "",
  metalPreference: "",
  stonePreference: "",
  stoneDetail: "",
  metalOptions: {},
  stoneOptions: {},
  coin: emptyCoin,
  budgetRange: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  contactPreference: "",
  appointmentDate: "",
  appointmentTime: "",
  note: "",
  consent: false,
};

type Status = "idle" | "submitting" | "success" | "error";

export function BespokeRequestForm({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const t = dict.request;
  const v = t.validation;
  const [values, setValues] = useState<BespokeFormValues>(initialValues);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const isCoin = values.jewelryType === COIN;
  const order = isCoin ? COIN_STEP_ORDER : STEP_ORDER;
  const [direction, setDirection] = useState<1 | -1>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState<number | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const tokenRef = useRef<string | null>(null);
  const tokenPromise = useRef<Promise<void> | null>(null);
  const itemsRef = useRef<UploadItem[]>([]);
  const prevStep = useRef(0);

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

  // Anti-spam token is requested on first interaction (not on every page view).
  const ensureToken = useCallback(() => {
    if (tokenRef.current || tokenPromise.current) return tokenPromise.current ?? Promise.resolve();
    tokenPromise.current = fetchFormToken().then((tok) => {
      tokenRef.current = tok;
      tokenPromise.current = null;
    });
    return tokenPromise.current;
  }, []);

  // Pre-select a piece when chosen elsewhere on the page.
  useEffect(() => {
    const onSelect = (e: Event) => {
      const type = (e as CustomEvent<BespokeSelectDetail>).detail?.type;
      if ((JEWELRY_TYPES as readonly string[]).includes(type)) {
        setValues((s) => ({ ...s, jewelryType: type }));
        setErrors((s) => ({ ...s, jewelryType: "" }));
        setStep(0);
        void ensureToken();
      }
    };
    window.addEventListener(BESPOKE_SELECT_EVENT, onSelect);
    return () => window.removeEventListener(BESPOKE_SELECT_EVENT, onSelect);
  }, [ensureToken]);

  // A gemstone chosen in the hero showcase pre-fills the stone preference.
  useEffect(() => {
    const onStone = (e: Event) => {
      const detail = (e as CustomEvent<BespokeStoneDetail>).detail;
      if (!detail || !(STONES as readonly string[]).includes(detail.stone)) return;
      setValues((s) => ({
        ...s,
        stonePreference: detail.stone,
        stoneDetail: detail.detail.slice(0, 80),
        // The showcase cut / colour land in the configurator's matching options (invalid ones are dropped).
        stoneOptions: pruneOptions("stone", detail.stone, detail.options ?? {}),
      }));
      void ensureToken();
      const root = rootRef.current;
      if (!root) return;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      root.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      headingRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener(BESPOKE_STONE_EVENT, onStone);
    return () => window.removeEventListener(BESPOKE_STONE_EVENT, onStone);
  }, [ensureToken]);

  // Move focus to the step heading after the step changes (not on first paint).
  useEffect(() => {
    if (prevStep.current === step) return; // initial mount / StrictMode re-run: do nothing
    prevStep.current = step;
    headingRef.current?.focus({ preventScroll: true });
    const root = rootRef.current;
    if (root) {
      const top = root.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.4) root.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [step]);

  const set = <K extends keyof BespokeFormValues>(key: K, value: BespokeFormValues[K]) => {
    void ensureToken();
    setValues((s) => ({ ...s, [key]: value }));
    if (errors[key]) setErrors((s) => ({ ...s, [key]: "" }));
  };

  /** Merge several values at once (used by the visual configurator). */
  const patch = useCallback(
    (p: Partial<BespokeFormValues>) => {
      void ensureToken();
      setValues((s) => ({ ...s, ...p }));
    },
    [ensureToken],
  );

  /** Merge into the coin order (the coin configurator's single update path). */
  const updateCoin = useCallback(
    (p: Partial<CoinFormState>) => {
      void ensureToken();
      setValues((s) => ({ ...s, coin: { ...s.coin, ...p } }));
      setErrors((s) => (s.coin ? { ...s, coin: "" } : s));
    },
    [ensureToken],
  );

  const message = (code?: string) => {
    if (!code) return undefined;
    if (code in v) return v[code as keyof typeof v];
    return v.required;
  };

  const validate = useCallback(
    (ids: StepId[]): Record<string, string> => {
      const result = bespokeSchema.safeParse({ ...toWire(values), locale });
      const all = result.success ? {} : fieldErrors(result.error.issues);
      const out: Record<string, string> = {};
      for (const id of ids) {
        for (const field of stepFields[id]) {
          if (field in all) out[field] = all[field];
        }
        if (id === "idea") {
          const e = ideaOrImageError(values.description, items.length);
          if (e) out.description = e;
        }
        if (id === "appointment" && values.appointmentDate && values.appointmentDate < todayIso()) {
          out.appointmentDate = "date";
        }
      }
      return out;
    },
    [values, items.length, locale],
  );

  const go = (to: number) => {
    setDirection(to > step ? 1 : -1);
    setStep(to);
    setReached((r) => Math.max(r, to));
  };

  const next = () => {
    const id = order[step];
    const found = validate([id]);
    setErrors((s) => ({ ...s, ...Object.fromEntries(stepFields[id].map((f) => [f, ""])), ...(id === "idea" ? { description: "" } : {}), ...found }));
    if (Object.keys(found).length) return;
    go(Math.min(step + 1, order.length - 1));
  };

  const submit = async () => {
    setServerError(null);
    const found = validate(order);
    setErrors(found);
    const firstBad = order.findIndex((id) =>
      Object.keys(found).some((k) => (stepFields[id] as readonly string[]).includes(k) || (id === "idea" && k === "description")),
    );
    if (firstBad !== -1) {
      setDirection(firstBad > step ? 1 : -1);
      setStep(firstBad);
      return;
    }

    setStatus("submitting");
    setProgress(items.length ? 0 : null);
    await ensureToken();
    if (!tokenRef.current) tokenRef.current = await fetchFormToken();

    const result = await submitBespoke(
      { ...toWire(values), locale, company: honeypot.current?.value ?? "", formToken: tokenRef.current ?? undefined },
      items.map((i) => i.file),
      setProgress,
    );
    setProgress(null);

    if (result.ok) {
      setReference(result.reference);
      setStatus("success");
      items.forEach((i) => URL.revokeObjectURL(i.previewUrl));
      requestAnimationFrame(() => rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      return;
    }

    // Spent / rejected tokens must be renewed before another attempt.
    if (result.code === "invalid_token" || result.code === "too_fast") {
      tokenRef.current = null;
      void ensureToken();
    }
    if (result.code === "validation" && result.fields) {
      setErrors(result.fields);
      const idx = order.findIndex((id) =>
        Object.keys(result.fields ?? {}).some((k) => (stepFields[id] as readonly string[]).includes(k) || (id === "idea" && k === "description")),
      );
      if (idx !== -1) {
        setDirection(idx > step ? 1 : -1);
        setStep(idx);
      }
    }
    setServerError(result.code === "validation" ? "validation" : result.code);
    setStatus("error");
  };

  const reset = () => {
    setValues(initialValues);
    setItems([]);
    setErrors({});
    setStep(0);
    setReached(0);
    setReference(null);
    setServerError(null);
    setStatus("idle");
    tokenRef.current = null;
  };

  const errorText = (code: string | null) => {
    switch (code) {
      case "rate_limited":
        return t.errors.rateLimited;
      case "not_configured":
        return t.errors.notConfigured;
      case "network":
        return t.errors.network;
      case "validation":
        return v.summary;
      default:
        return t.errors.generic;
    }
  };

  // A coin re-words its steps ("build your coin", quote request) and runs them in its own order: configurator first.
  const steps = isCoin
    ? COIN_STEP_ORDER.map((id) => {
        const base = t.steps.find((s) => s.id === id)!;
        return id in t.coin.steps ? { ...base, ...t.coin.steps[id as keyof typeof t.coin.steps] } : base;
      })
    : t.steps;
  const stepId = order[step];
  const stepCopy = steps[step];
  // The coin's size, metal and quantity are required, so its configurator step cannot be skipped.
  const optionalStep = OPTIONAL_STEPS.includes(stepId) && !(isCoin && stepId === "preferences");
  const coinError = errors.coin ? { code: errors.coin, text: message(errors.coin) ?? v.required } : undefined;
  const isLast = step === order.length - 1;
  const submitting = status === "submitting";

  // ---------- Success ----------
  if (status === "success") {
    return (
      <div ref={rootRef} className="scroll-mt-28 border-t border-ink/15 py-20 md:py-28" role="status" aria-live="polite">
        <Eyebrow className="mb-8 text-champagne-deep">{t.success.eyebrow}</Eyebrow>
        <RevealText as="h3" text={t.success.title} className="display-xl mb-10 text-balance" immediate />
        <m.p
          className="lead max-w-xl text-charcoal"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 1.2 }}
        >
          {t.success.text}
        </m.p>
        {reference ? (
          <m.p
            className="mt-10 inline-flex items-center gap-5 border border-ink/20 px-6 py-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.3, duration: 1.2 }}
          >
            <span className="label-caps text-mute">{t.success.reference}</span>
            <span className="font-serif text-2xl tracking-[0.12em]">{reference}</span>
          </m.p>
        ) : null}
        <div className="mt-14">
          <Button variant="outline" onClick={reset}>
            {t.success.again}
          </Button>
        </div>
      </div>
    );
  }

  // ---------- Form ----------
  return (
    <div ref={rootRef} className="scroll-mt-28 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
      {/* Stepper */}
      <nav aria-label={t.eyebrow} className="lg:col-span-4 xl:col-span-3">
        <div className="lg:sticky lg:top-32">
          {/* Mobile: segmented progress */}
          <div className="lg:hidden">
            <p className="label-caps mb-4 flex justify-between text-mute">
              <span>
                {t.stepWord} {step + 1} {t.of} {order.length}
              </span>
              <span>{stepCopy.title}</span>
            </p>
            <div className="flex gap-1.5" aria-hidden="true">
              {order.map((id, i) => (
                <span key={id} className="relative h-px flex-1 bg-ink/15">
                  <span
                    className={clsx(
                      "absolute inset-0 origin-left bg-ink transition-transform duration-1000 ease-luxe",
                      i <= step ? "scale-x-100" : "scale-x-0",
                    )}
                  />
                </span>
              ))}
            </div>
          </div>

          {/* Desktop: index */}
          <ol className="hidden lg:block">
            {steps.map((s, i) => {
              const can = i <= reached && !submitting;
              return (
                <li key={s.id} className="hairline-t last:border-b last:border-b-ink/15">
                  <button
                    type="button"
                    disabled={!can}
                    aria-current={i === step ? "step" : undefined}
                    onClick={() => go(i)}
                    className={clsx(
                      "group flex w-full items-baseline gap-4 py-4 text-left transition-colors duration-500",
                      i === step ? "text-ink" : can ? "text-ink/55 hover:text-ink" : "text-ink/30",
                    )}
                  >
                    <span className="label-caps w-6 tabular-nums text-champagne-deep">{String(i + 1).padStart(2, "0")}</span>
                    <span className={clsx("font-serif text-[1.35rem] font-light leading-tight transition-transform duration-700 ease-luxe", i === step && "translate-x-1.5 italic")}>
                      {s.title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </nav>

      {/* Step panel */}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (submitting) return;
          if (isLast) void submit();
          else next();
        }}
        onFocusCapture={() => void ensureToken()}
        className="lg:col-span-8 xl:col-span-8 xl:col-start-5"
        aria-busy={submitting}
      >
        {/* Honeypot — invisible to people, irresistible to bots */}
        <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Company
            <input ref={honeypot} type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>

        {values.stoneDetail ? (
          <p className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 border border-champagne-deep/40 px-5 py-3.5">
            <span className="label-caps text-champagne-deep">{t.preferredStone.label}</span>
            <span className="font-serif text-lg font-light">{values.stoneDetail}</span>
            <span className="text-sm font-light text-mute">{t.preferredStone.source}</span>
            <button
              type="button"
              onClick={() => setValues((s) => ({ ...s, stonePreference: "", stoneDetail: "", stoneOptions: {} }))}
              aria-label={t.preferredStone.clear}
              className="label-caps ml-auto text-mute underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              ×
            </button>
          </p>
        ) : null}

        <div className="min-h-[30rem] border-t border-ink/15 pt-10 md:pt-14">
          <div className="mb-10 md:mb-12">
            <p className="label-caps mb-4 hidden items-center gap-3 text-champagne-deep lg:flex">
              <span className="tabular-nums">{String(step + 1).padStart(2, "0")}</span>
              <span aria-hidden="true" className="h-px w-8 bg-current opacity-60" />
              {optionalStep ? <span className="text-mute">{t.optional}</span> : null}
            </p>
            <h3 ref={headingRef} tabIndex={-1} className="display-md outline-none">
              {stepCopy.title}
            </h3>
            <p className="mt-3 max-w-lg font-light text-mute">{stepCopy.hint}</p>
          </div>

          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <m.div
              key={stepId}
              custom={direction}
              variants={{
                enter: (d: number) => ({ opacity: 0, x: d * 28 }),
                center: { opacity: 1, x: 0 },
                exit: (d: number) => ({ opacity: 0, x: d * -20, transition: { duration: 0.3 } }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.8 }}
            >
              {stepId === "type" && (
                <PieceSelector
                  legend={stepCopy.title}
                  options={t.types}
                  value={values.jewelryType}
                  onChange={(id) => set("jewelryType", id)}
                  error={message(errors.jewelryType)}
                />
              )}

              {stepId === "inspiration" && (
                <ImageUploader copy={t.upload} items={items} onChange={setItems} progress={progress} disabled={submitting} />
              )}

              {stepId === "idea" && (
                <FormField label={t.idea.label} error={message(errors.description)}>
                  {(aria) => (
                    <>
                      <textarea
                        {...aria}
                        value={values.description}
                        onChange={(e) => set("description", e.target.value)}
                        placeholder={isCoin ? t.coin.ideaPlaceholder : t.idea.placeholder}
                        rows={7}
                        maxLength={4000}
                        className="field-input min-h-[15rem] resize-y border border-ink/25 !bg-pearl/60 p-5 font-serif text-[1.35rem] font-light leading-[1.5] focus:!border-champagne-deep md:p-7 md:text-[1.6rem]"
                      />
                      <p className="label-caps mt-3 text-right text-[0.6rem] tabular-nums text-mute">
                        {values.description.length} / 4000 {t.idea.counter}
                      </p>
                    </>
                  )}
                </FormField>
              )}

              {stepId === "preferences" &&
                (isCoin ? (
                  <CoinConfigurator dict={dict} locale={locale} coin={values.coin} update={updateCoin} error={coinError} />
                ) : (
                  <MaterialAndStoneStep dict={dict} values={values} update={patch} />
                ))}

              {stepId === "appointment" && (
                <div className="space-y-10">
                  {isCoin ? <CoinSummary copy={t.coin} prefs={t.preferences} locale={locale} coin={values.coin} compact /> : null}
                  <div className="grid gap-x-10 gap-y-2 sm:grid-cols-2">
                    <FormField label={t.appointment.firstName} error={message(errors.firstName)}>
                      {(aria) => (
                        <input {...aria} type="text" autoComplete="given-name" value={values.firstName} onChange={(e) => set("firstName", e.target.value)} className="field-input" />
                      )}
                    </FormField>
                    <FormField label={t.appointment.lastName} error={message(errors.lastName)}>
                      {(aria) => (
                        <input {...aria} type="text" autoComplete="family-name" value={values.lastName} onChange={(e) => set("lastName", e.target.value)} className="field-input" />
                      )}
                    </FormField>
                    <FormField label={t.appointment.phone} error={message(errors.phone)}>
                      {(aria) => (
                        <input {...aria} type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={(e) => set("phone", e.target.value)} className="field-input" />
                      )}
                    </FormField>
                    <FormField label={t.appointment.email} error={message(errors.email)}>
                      {(aria) => (
                        <input {...aria} type="email" inputMode="email" autoComplete="email" value={values.email} onChange={(e) => set("email", e.target.value)} className="field-input" />
                      )}
                    </FormField>
                  </div>

                  <ChoiceChips
                    labelId="pref-contact"
                    label={t.appointment.contact.label}
                    options={t.appointment.contact.options}
                    value={values.contactPreference}
                    onChange={(id) => set("contactPreference", id)}
                    allowClear={false}
                    error={message(errors.contactPreference)}
                  />

                  <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
                    <FormField label={t.appointment.date} optionalLabel={t.optional} error={message(errors.appointmentDate)}>
                      {(aria) => (
                        <input {...aria} type="date" min={todayIso()} value={values.appointmentDate} onChange={(e) => set("appointmentDate", e.target.value)} className="field-input" />
                      )}
                    </FormField>
                    <div className="sm:pt-0">
                      <ChoiceChips
                        labelId="pref-time"
                        label={t.appointment.time.label}
                        options={t.appointment.time.options}
                        value={values.appointmentTime}
                        onChange={(id) => set("appointmentTime", id)}
                      />
                    </div>
                  </div>

                  <FormField label={t.appointment.note} optionalLabel={t.optional}>
                    {(aria) => (
                      <textarea
                        {...aria}
                        rows={3}
                        maxLength={1000}
                        value={values.note}
                        onChange={(e) => set("note", e.target.value)}
                        placeholder={t.appointment.notePlaceholder}
                        className="field-input resize-y"
                      />
                    )}
                  </FormField>

                  <div>
                    <label className="flex cursor-pointer items-start gap-4">
                      <input
                        type="checkbox"
                        checked={values.consent}
                        onChange={(e) => set("consent", e.target.checked)}
                        aria-invalid={errors.consent ? true : undefined}
                        aria-describedby={errors.consent ? "consent-err" : undefined}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className="mt-1 grid h-5 w-5 shrink-0 place-items-center border border-ink/40 transition-colors duration-500 peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-champagne-deep [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"
                      >
                        <svg width="11" height="9" viewBox="0 0 11 9" fill="none" stroke="#fbf9f5" strokeWidth="1.2">
                          <path d="M1 4.5l3 3L10 1" />
                        </svg>
                      </span>
                      <span className="text-[0.9rem] font-light leading-relaxed text-charcoal">
                        {t.appointment.consent}{" "}
                        <Link href={localizedHref(locale, "/legal/privacy-policy")} target="_blank" className="link-line-static whitespace-nowrap">
                          {t.appointment.consentLinks.privacy}
                        </Link>
                        {" · "}
                        <Link href={localizedHref(locale, "/legal/kvkk")} target="_blank" className="link-line-static whitespace-nowrap">
                          {t.appointment.consentLinks.kvkk}
                        </Link>
                      </span>
                    </label>
                    <p id="consent-err" role={errors.consent ? "alert" : undefined} className="mt-2 min-h-[1.25rem] pl-9 text-[0.8125rem] text-[#9a3b2e]">
                      {message(errors.consent) ?? ""}
                    </p>
                  </div>
                </div>
              )}
            </m.div>
          </AnimatePresence>
        </div>

        {/* Status / errors */}
        <div aria-live="assertive" className="mt-8 min-h-[1.5rem]">
          {status === "error" && serverError ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-l border-[#9a3b2e] pl-5 text-[0.9rem] text-[#7d2f24]" role="alert">
              <p>{errorText(serverError)}</p>
            </div>
          ) : Object.values(errors).some(Boolean) ? (
            <p className="text-[0.8125rem] text-[#9a3b2e]">{v.summary}</p>
          ) : null}
        </div>

        {/* Navigation */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
          <div className="flex items-center gap-8">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => go(step - 1)}
                disabled={submitting}
                className="label-caps link-line inline-flex min-h-[3rem] items-center gap-3 disabled:opacity-40"
              >
                <span aria-hidden="true">←</span> {t.back}
              </button>
            ) : null}
            {optionalStep ? (
              <button
                type="button"
                onClick={() => go(step + 1)}
                className="label-caps link-line inline-flex min-h-[3rem] items-center text-mute hover:text-ink"
              >
                {t.skip}
              </button>
            ) : null}
          </div>

          {isLast ? (
            <Button type="submit" disabled={submitting} className="w-full sm:w-auto" arrow={!submitting}>
              {submitting ? (
                <span className="inline-flex items-center gap-3">
                  <span className="relative inline-block h-3 w-3" aria-hidden="true">
                    <span className="absolute inset-0 animate-spin rounded-full border border-current border-t-transparent" />
                  </span>
                  {progress !== null && items.length ? `${t.uploadingProgress} ${Math.round(progress * 100)}%` : t.submitting}
                </span>
              ) : status === "error" ? (
                t.errors.retry
              ) : (
                isCoin ? t.coin.submit : t.submit
              )}
            </Button>
          ) : (
            <Button type="submit" className="w-full sm:w-auto">
              {t.continue}
            </Button>
          )}
        </div>

        {/* Upload progress bar */}
        {submitting && progress !== null ? (
          <div className="mt-6 h-px w-full bg-ink/15" role="progressbar" aria-label={t.uploadingProgress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            <div className="h-full bg-champagne-deep transition-[width] duration-300" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        ) : null}
      </form>
    </div>
  );
}
