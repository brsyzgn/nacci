import clsx from "clsx";

export function Eyebrow({
  children,
  className,
  rule = true,
}: {
  children: React.ReactNode;
  className?: string;
  rule?: boolean;
}) {
  return (
    <p className={clsx("eyebrow flex items-center gap-4", className)}>
      {rule ? <span aria-hidden="true" className="h-px w-10 bg-current opacity-50" /> : null}
      <span>{children}</span>
    </p>
  );
}
