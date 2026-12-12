import clsx from "clsx";

/**
 * Progressive disclosure: content eases in (opacity 0 → 1, 12 px rise, ~600 ms,
 * the site's "luxe" curve) and its row of space opens with it — no bounce, no
 * accordion snap. Closed content is inert, so it is also out of the tab order
 * and the accessibility tree.
 */
export function Disclose({
  open,
  children,
  className,
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      inert={!open}
      aria-hidden={!open}
      className={clsx(
        "grid transition-[grid-template-rows,opacity] duration-[650ms] ease-luxe motion-reduce:transition-none",
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        className,
      )}
    >
      <div className="-mx-2 min-h-0 overflow-hidden px-2">
        <div
          className={clsx(
            "transition-transform duration-[650ms] ease-luxe motion-reduce:transition-none",
            open ? "translate-y-0" : "translate-y-3",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
