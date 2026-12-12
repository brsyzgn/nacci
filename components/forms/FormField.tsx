import { useId } from "react";
import clsx from "clsx";

interface FieldAria {
  id: string;
  "aria-invalid": boolean | undefined;
  "aria-describedby": string | undefined;
}

export function FormField({
  label,
  error,
  hint,
  optionalLabel,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  optionalLabel?: string;
  className?: string;
  children: (aria: FieldAria) => React.ReactNode;
}) {
  const id = useId();
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={clsx("group/field", className)}>
      <label htmlFor={id} className="label-caps mb-1 flex items-baseline justify-between gap-4 text-mute">
        <span>{label}</span>
        {optionalLabel ? <span className="text-[0.6rem] normal-case tracking-[0.12em] opacity-70">{optionalLabel}</span> : null}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint ? (
        <p id={hintId} className="mt-2 text-xs font-light text-mute">
          {hint}
        </p>
      ) : null}
      <p id={errId} role={error ? "alert" : undefined} className="mt-2 min-h-[1.25rem] text-[0.8125rem] text-[#9a3b2e]">
        {error ?? ""}
      </p>
    </div>
  );
}
