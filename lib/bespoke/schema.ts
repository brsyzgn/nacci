import { z } from "zod";
import {
  CONTACT_PREFERENCES,
  JEWELRY_TYPES,
  LIMITS,
  METALS,
  STONES,
  TIME_SLOTS,
} from "./constants";
import { optionsAreValid } from "./configurator";
import {
  COIN_ACCESSORIES,
  COIN_BOXES,
  COIN_FINISHES,
  COIN_METALS,
  COIN_QUANTITY_MAX,
  COIN_QUANTITY_MIN,
  COIN_SIZES,
  type CoinFormState,
} from "./coin";

/**
 * Single source of truth for validation — imported by the browser (per-step
 * validation) AND the route handler (authoritative validation). Messages are
 * stable error CODES; the UI translates them from the dictionary.
 */
const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), z.enum(values).optional());

const optionalText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().max(max).optional());

/** `{ fieldId: optionId }` — validated against the configuration in `superRefine` below. */
const optionMap = z
  .record(z.string().max(32), z.string().max(32))
  .default({})
  .refine((m) => Object.keys(m).length <= 8, { message: "invalid" });

const phoneRegex = /^[+()\d\s.\-]{7,24}$/;

const uniqueList = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .array(z.enum(values))
    .max(values.length)
    .default([])
    .refine((list) => new Set(list).size === list.length, { message: "invalid" });

/** Commemorative coin ("Hatıra Para") selection. Messages are codes the dictionary translates. */
const coinSchema = z.object({
  size: z.enum(COIN_SIZES, { message: "coinSize" }),
  metal: z.enum(COIN_METALS, { message: "coinMetal" }),
  finishes: uniqueList(COIN_FINISHES),
  accessories: uniqueList(COIN_ACCESSORIES),
  box: optionalEnum(COIN_BOXES),
  quantity: z
    .number({ message: "coinQuantity" })
    .int({ message: "coinQuantity" })
    .min(COIN_QUANTITY_MIN, { message: "coinQuantity" })
    .max(COIN_QUANTITY_MAX, { message: "coinQuantity" }),
});

export const bespokeSchema = z.object({
  jewelryType: z.enum(JEWELRY_TYPES, { message: "required" }),
  description: z.string().trim().max(LIMITS.maxDescription, { message: "ideaShort" }).default(""),
  metalPreference: optionalEnum(METALS),
  stonePreference: optionalEnum(STONES),
  /** Free-text refinement of `stonePreference`, e.g. "Round Brilliant" — set when a stone is chosen from the hero showcase. */
  stoneDetail: optionalText(80),
  /** Metal sub-choices, e.g. `{ goldPurity: "18k" }`. */
  metalOptions: optionMap,
  /** Gemstone sub-choices, e.g. `{ cut: "round", carat: "1.00", diamondColor: "g-h" }`. */
  stoneOptions: optionMap,
  /** Only for `jewelryType: "commemorative-coin"`. */
  coin: coinSchema.optional(),
  budgetRange: optionalText(80),
  firstName: z.string().trim().min(1, { message: "required" }).max(80, { message: "required" }),
  lastName: z.string().trim().min(1, { message: "required" }).max(80, { message: "required" }),
  email: z
    .string()
    .trim()
    .min(1, { message: "required" })
    .max(254, { message: "email" })
    .pipe(z.email({ message: "email" })),
  phone: z
    .string()
    .trim()
    .min(1, { message: "required" })
    .refine((v) => phoneRegex.test(v) && v.replace(/\D/g, "").length >= 7, { message: "phone" }),
  contactPreference: z.enum(CONTACT_PREFERENCES, { message: "required" }),
  appointmentDate: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "date" })
      .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), { message: "date" })
      .optional(),
  ),
  appointmentTime: optionalEnum(TIME_SLOTS),
  note: optionalText(1000),
  consent: z.literal(true, { message: "consent" }),
  locale: z.enum(["en", "tr"]).default("en"),
  /** Honeypot — must stay empty. Bots fill it. */
  company: z.string().max(200).optional(),
  formToken: z.string().max(300).optional(),
})
  .superRefine((v, ctx) => {
    if (!optionsAreValid("metal", v.metalPreference, v.metalOptions)) {
      ctx.addIssue({ code: "custom", path: ["metalOptions"], message: "invalid" });
    }
    if (!optionsAreValid("stone", v.stonePreference, v.stoneOptions)) {
      ctx.addIssue({ code: "custom", path: ["stoneOptions"], message: "invalid" });
    }
    const isCoin = v.jewelryType === "commemorative-coin";
    if (isCoin && !v.coin) {
      ctx.addIssue({ code: "custom", path: ["coin"], message: "coinSize" });
    }
    if (!isCoin && v.coin) {
      ctx.addIssue({ code: "custom", path: ["coin"], message: "invalid" });
    }
  });

export type BespokeInput = z.infer<typeof bespokeSchema>;
/** Shape of the form's local state (strings for text controls, boolean for consent). */
export type BespokeFormValues = {
  jewelryType: string;
  description: string;
  metalPreference: string;
  stonePreference: string;
  stoneDetail: string;
  metalOptions: Record<string, string>;
  stoneOptions: Record<string, string>;
  coin: CoinFormState;
  budgetRange: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  contactPreference: string;
  appointmentDate: string;
  appointmentTime: string;
  note: string;
  consent: boolean;
};

export const stepFields = {
  type: ["jewelryType"],
  inspiration: [],
  idea: ["description"],
  /** Validated only for the commemorative coin (the other pieces have no required preference). */
  preferences: ["coin"],
  appointment: [
    "firstName",
    "lastName",
    "email",
    "phone",
    "contactPreference",
    "appointmentDate",
    "consent",
  ],
} as const satisfies Record<string, readonly (keyof BespokeInput)[]>;

export type StepId = keyof typeof stepFields;

/** Business rule: the client must describe the piece OR share at least one image. */
export function ideaOrImageError(description: string, imageCount: number): "ideaOrImage" | "ideaShort" | null {
  const len = description.trim().length;
  if (imageCount > 0) return null;
  if (len === 0) return "ideaOrImage";
  if (len < LIMITS.minDescription) return "ideaShort";
  return null;
}

export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Collapse zod issues into `{ field: code }`. */
export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
