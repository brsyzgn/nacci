import Link from "next/link";
import clsx from "clsx";

export function Arrow({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="22"
      height="10"
      viewBox="0 0 22 10"
      fill="none"
      className={clsx("transition-transform duration-700 ease-luxe", className)}
    >
      <path d="M0 5h20M16 1l4 4-4 4" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

type Variant = "solid" | "outline";
type Surface = "light" | "dark";

const base =
  "group relative inline-flex items-center justify-center overflow-hidden border label-caps whitespace-nowrap select-none transition-colors duration-700 ease-luxe disabled:pointer-events-none disabled:opacity-45";

const styles: Record<Surface, Record<Variant, { box: string; sweep: string }>> = {
  light: {
    solid: {
      box: "border-ink bg-ink text-pearl hover:text-ink focus-visible:text-ink",
      sweep: "bg-champagne-soft",
    },
    outline: {
      box: "border-ink/35 text-ink hover:border-ink hover:text-pearl focus-visible:text-pearl",
      sweep: "bg-ink",
    },
  },
  dark: {
    solid: {
      box: "border-pearl bg-pearl text-ink hover:text-ink focus-visible:text-ink",
      sweep: "bg-champagne-soft",
    },
    outline: {
      box: "border-pearl/40 text-pearl hover:border-pearl hover:text-ink focus-visible:text-ink",
      sweep: "bg-pearl",
    },
  },
};

const sizes = {
  md: "min-h-[3.5rem] gap-4 px-8 py-4",
  sm: "min-h-[2.75rem] gap-3 px-5 py-2.5",
} as const;

interface StyleProps {
  size?: keyof typeof sizes;
  variant?: Variant;
  surface?: Surface;
  arrow?: boolean;
  className?: string;
  children: React.ReactNode;
}

function Inner({ variant = "solid", surface = "light", arrow = true, children }: StyleProps) {
  return (
    <>
      <span
        aria-hidden="true"
        className={clsx(
          "absolute inset-0 origin-bottom scale-y-0 transition-transform duration-700 ease-luxe group-hover:scale-y-100 group-focus-visible:scale-y-100",
          styles[surface][variant].sweep,
        )}
      />
      <span className="relative z-10">{children}</span>
      {arrow ? <Arrow className="relative z-10 group-hover:translate-x-1.5" /> : null}
    </>
  );
}

function classes({ variant = "solid", surface = "light", size = "md", className }: StyleProps) {
  return clsx(base, sizes[size], styles[surface][variant].box, className);
}

type ButtonLinkProps = StyleProps &
  Omit<React.ComponentProps<typeof Link>, "className" | "children">;

/** Navigational button (renders a Next.js Link). */
export function ButtonLink({ variant, surface, size, arrow, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link {...rest} className={classes({ variant, surface, size, className, children })}>
      <Inner variant={variant} surface={surface} arrow={arrow}>
        {children}
      </Inner>
    </Link>
  );
}

type ButtonProps = StyleProps & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

/** Action button. */
export function Button({ variant, surface, size, arrow, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button {...rest} type={type} className={classes({ variant, surface, size, className, children })}>
      <Inner variant={variant} surface={surface} arrow={arrow}>
        {children}
      </Inner>
    </button>
  );
}
