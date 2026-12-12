"use client";

import { useCallback, useId, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import clsx from "clsx";
import { format } from "@/lib/format";
import { ACCEPTED_IMAGE_EXTENSIONS, LIMITS } from "@/lib/bespoke/constants";
import { isAcceptedImage, maxFileMb } from "@/lib/bespoke/client";

/** The strings the uploader needs — satisfied by `dict.request.upload` and by the contact form's copy. */
export interface UploadCopy {
  drop: string;
  browse: string;
  dropActive: string;
  formats: string;
  uses: string[];
  empty: string;
  remove: string;
  added: string;
  previewUnavailable: string;
  errors: { tooMany: string; tooLarge: string; badType: string };
}

export interface UploadItem {
  id: string;
  file: File;
  /** blob: URL for preview; revoked on removal. */
  previewUrl: string;
}

const formatSize = (bytes: number) =>
  bytes > 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export function ImageUploader({
  copy,
  items,
  onChange,
  progress,
  disabled,
  variant = "default",
}: {
  copy: UploadCopy;
  /** `atelier`: compact, dark-surface layout used by the private appointment form. */
  variant?: "default" | "atelier";
  items: UploadItem[];
  onChange: (items: UploadItem[]) => void;
  /** 0..1 while the form is uploading, otherwise null. */
  progress: number | null;
  disabled?: boolean;
}) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [broken, setBroken] = useState<Set<string>>(new Set());
  const dragDepth = useRef(0);

  const add = useCallback(
    (incoming: File[]) => {
      const next = [...items];
      const errs: string[] = [];
      for (const file of incoming) {
        if (next.length >= LIMITS.maxFiles) {
          errs.push(format(copy.errors.tooMany, { count: LIMITS.maxFiles }));
          break;
        }
        if (!isAcceptedImage(file)) {
          errs.push(format(copy.errors.badType, { name: file.name }));
          continue;
        }
        if (file.size > LIMITS.maxFileBytes) {
          errs.push(format(copy.errors.tooLarge, { name: file.name, size: maxFileMb }));
          continue;
        }
        if (next.some((i) => i.file.name === file.name && i.file.size === file.size)) continue;
        next.push({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) });
      }
      setProblems(errs);
      onChange(next);
    },
    [items, onChange, copy.errors],
  );

  const remove = (id: string) => {
    const target = items.find((i) => i.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    setProblems([]);
    onChange(items.filter((i) => i.id !== id));
  };

  const uploading = progress !== null;

  if (variant === "atelier") {
    return (
      <div>
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            dragDepth.current += 1;
            setDragging(true);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => {
            dragDepth.current = Math.max(0, dragDepth.current - 1);
            if (dragDepth.current === 0) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            dragDepth.current = 0;
            setDragging(false);
            if (!disabled) add(Array.from(e.dataTransfer.files));
          }}
        >
          <input
            id={inputId}
            type="file"
            multiple
            accept={`image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,${ACCEPTED_IMAGE_EXTENSIONS.join(",")}`}
            className="peer sr-only"
            disabled={disabled}
            onChange={(e) => {
              add(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
          <label
            htmlFor={inputId}
            className={clsx(
              "group/upload flex min-h-[4.5rem] cursor-pointer flex-wrap items-center gap-x-6 gap-y-2 border border-dashed px-5 py-4 transition-[background-color,border-color] duration-700 ease-luxe",
              "peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-champagne-soft",
              dragging ? "border-champagne-soft bg-pearl/[0.06]" : "border-pearl/25 hover:border-champagne-soft/70 hover:bg-pearl/[0.03]",
              disabled && "pointer-events-none opacity-50",
            )}
          >
            <span className="label-caps inline-flex items-center gap-4 text-pearl">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1" className="text-champagne-soft transition-transform duration-700 ease-luxe group-hover/upload:translate-y-[-2px]">
                <path d="M9 13V3M4.5 7.5L9 3l4.5 4.5M2 15h14" />
              </svg>
              {dragging ? copy.dropActive : copy.browse}
            </span>
            <span className="text-[0.85rem] font-light text-pearl/60">{copy.drop}</span>
          </label>
        </div>
        <p className="mt-3 text-[0.75rem] font-light leading-relaxed text-pearl/55">
          {format(copy.formats, { size: maxFileMb, count: LIMITS.maxFiles })}
        </p>

        <div aria-live="polite">
          {problems.map((p) => (
            <p key={p} className="mt-3 text-[0.8125rem] text-[#e6a999]">
              {p}
            </p>
          ))}
        </div>

        {items.length > 0 ? (
          <div className="mt-5">
            <p className="label-caps mb-4 text-[0.6rem] text-pearl/55" aria-live="polite">
              {format(copy.added, { n: items.length, max: LIMITS.maxFiles })}
            </p>
            <ul className="flex flex-wrap gap-3">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <m.li
                    key={item.id}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.3 } }}
                    transition={{ duration: 0.7 }}
                    className="relative h-20 w-20 overflow-hidden bg-night-soft"
                  >
                    {broken.has(item.id) ? (
                      <span className="label-caps grid h-full w-full place-items-center p-1 text-center text-[0.55rem] text-pearl/60">
                        {copy.previewUnavailable}
                      </span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- blob: preview, not optimisable
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="h-full w-full object-cover"
                        onError={() => setBroken((s) => new Set(s).add(item.id))}
                      />
                    )}
                    {uploading ? (
                      <span className="absolute inset-x-0 bottom-0 h-0.5 bg-pearl/25">
                        <span className="block h-full bg-champagne-soft transition-[width] duration-300" style={{ width: `${Math.round((progress ?? 0) * 100)}%` }} />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => remove(item.id)}
                        aria-label={`${copy.remove}: ${item.file.name}`}
                        className="absolute right-1 top-1 grid h-7 w-7 place-items-center bg-night/80 text-pearl transition-colors duration-500 hover:bg-pearl hover:text-ink focus-visible:bg-pearl focus-visible:text-ink"
                      >
                        <svg aria-hidden="true" width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1">
                          <path d="M1 1l10 10M11 1L1 11" />
                        </svg>
                      </button>
                    )}
                  </m.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          if (!disabled) add(Array.from(e.dataTransfer.files));
        }}
        className="relative"
      >
        <input
          id={inputId}
          type="file"
          multiple
          accept={`image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,${ACCEPTED_IMAGE_EXTENSIONS.join(",")}`}
          className="peer sr-only"
          disabled={disabled}
          onChange={(e) => {
            add(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <label
          htmlFor={inputId}
          className={clsx(
            "relative flex min-h-[15rem] cursor-pointer flex-col items-center justify-center gap-4 border border-dashed px-6 py-12 text-center transition-[background-color,border-color] duration-700 ease-luxe",
            "peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-champagne-deep",
            dragging ? "border-champagne-deep bg-champagne-soft/25" : "border-ink/30 hover:border-ink/70 hover:bg-ivory/60",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-champagne-deep">
            <rect x="6" y="10" width="36" height="28" />
            <path d="M6 32l10-10 8 8 6-6 12 12" />
            <circle cx="32" cy="19" r="2.5" />
          </svg>
          <span className="font-serif text-2xl font-light md:text-3xl">{dragging ? copy.dropActive : copy.drop}</span>
          <span className="link-line-static label-caps text-mute">{copy.browse}</span>
          <span className="max-w-md text-xs font-light leading-relaxed text-mute">
            {format(copy.formats, { size: maxFileMb, count: LIMITS.maxFiles })}
          </span>
        </label>
      </div>

      <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1" aria-hidden="true">
        {copy.uses.map((u) => (
          <li key={u} className="label-caps text-[0.6rem] text-mute before:mr-3 before:content-['—'] first:before:content-none">
            {u}
          </li>
        ))}
      </ul>

      <div aria-live="polite" className="min-h-[1.5rem]">
        {problems.map((p) => (
          <p key={p} className="mt-3 text-[0.8125rem] text-[#9a3b2e]">
            {p}
          </p>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="mt-4 border-t border-ink/10 pt-6 text-sm font-light italic text-mute">{copy.empty}</p>
      ) : (
        <div className="mt-4 border-t border-ink/10 pt-6">
          <p className="label-caps mb-5 text-mute" aria-live="polite">
            {format(copy.added, { n: items.length, max: LIMITS.maxFiles })}
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <m.li
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.3 } }}
                  transition={{ duration: 0.7 }}
                  className="group relative"
                >
                  <div className="relative aspect-square overflow-hidden bg-stone">
                    {broken.has(item.id) ? (
                      <div className="grid h-full w-full place-items-center p-3 text-center">
                        <div>
                          <p className="label-caps text-[0.6rem] text-mute">{copy.previewUnavailable}</p>
                          <p className="mt-1 font-serif text-2xl uppercase text-ink/70">
                            {item.file.name.split(".").pop()?.slice(0, 5)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- blob: preview, not optimisable
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="h-full w-full object-cover"
                        onError={() => setBroken((s) => new Set(s).add(item.id))}
                      />
                    )}
                    {uploading ? (
                      <div className="absolute inset-0 flex items-end bg-night/35">
                        <div className="h-0.5 w-full bg-pearl/25">
                          <div
                            className="h-full bg-champagne-soft transition-[width] duration-300"
                            style={{ width: `${Math.round((progress ?? 0) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ) : null}
                    {!uploading ? (
                      <button
                        type="button"
                        onClick={() => remove(item.id)}
                        aria-label={`${copy.remove}: ${item.file.name}`}
                        className="absolute right-2 top-2 grid h-9 w-9 place-items-center bg-pearl/90 text-ink opacity-100 transition-opacity duration-500 hover:bg-ink hover:text-pearl md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
                      >
                        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1">
                          <path d="M1 1l10 10M11 1L1 11" />
                        </svg>
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-2 flex justify-between gap-3 text-[0.7rem] font-light text-mute">
                    <span className="truncate">{item.file.name}</span>
                    <span className="shrink-0 tabular-nums">{formatSize(item.file.size)}</span>
                  </p>
                </m.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      )}
    </div>
  );
}
