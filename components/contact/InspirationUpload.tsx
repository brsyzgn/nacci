"use client";

import type { Dictionary } from "@/content/en";
import { ImageUploader, type UploadItem } from "@/components/forms/ImageUploader";

/** "İlhamınızı paylaşın" — optional reference images, reusing the site's uploader and its validation. */
export function InspirationUpload({
  copy,
  optional,
  items,
  onChange,
  progress,
  disabled,
}: {
  copy: Dictionary["contact"]["form"]["upload"];
  optional: string;
  items: UploadItem[];
  onChange: (items: UploadItem[]) => void;
  progress: number | null;
  disabled?: boolean;
}) {
  return (
    <section aria-labelledby="inspiration-title">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h3 id="inspiration-title" className="font-serif text-[1.65rem] font-light leading-tight text-pearl md:text-[1.9rem]">
          {copy.title}
        </h3>
        <span className="label-caps shrink-0 text-[0.6rem] text-pearl/50">{optional}</span>
      </div>
      <p className="mb-6 max-w-md text-[0.95rem] font-light leading-relaxed text-pearl/70">{copy.text}</p>
      <ImageUploader
        variant="atelier"
        copy={{
          drop: copy.drop,
          browse: copy.button,
          dropActive: copy.dropActive,
          formats: copy.formats,
          uses: [],
          empty: "",
          remove: copy.remove,
          added: copy.added,
          previewUnavailable: copy.previewUnavailable,
          errors: copy.errors,
        }}
        items={items}
        onChange={onChange}
        progress={progress}
        disabled={disabled}
      />
    </section>
  );
}
