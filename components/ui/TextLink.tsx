import Link from "next/link";
import clsx from "clsx";
import { Arrow } from "./Button";

/** Quiet editorial link: animated underline + sliding arrow. */
export function TextLink({
  className,
  children,
  arrow = true,
  ...rest
}: Omit<React.ComponentProps<typeof Link>, "children"> & { children: React.ReactNode; arrow?: boolean }) {
  return (
    <Link
      {...rest}
      className={clsx("group inline-flex items-center gap-4 label-caps", className)}
    >
      <span className="link-line">{children}</span>
      {arrow ? <Arrow className="group-hover:translate-x-1.5" /> : null}
    </Link>
  );
}
