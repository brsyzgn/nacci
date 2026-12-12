import { Wordmark } from "@/components/ui/Wordmark";

/** Route-transition state: the wordmark, breathing. */
export default function Loading() {
  return (
    <div className="grid min-h-[100svh] place-items-center bg-pearl" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-8">
        <Wordmark className="animate-pulse" />
        <span className="relative block h-px w-24 overflow-hidden bg-ink/15" aria-hidden="true">
          <span className="absolute inset-y-0 left-0 w-1/2 -translate-x-full animate-[shimmer_1.8s_ease-in-out_infinite] bg-champagne" />
        </span>
        <span className="sr-only">Loading</span>
      </div>
    </div>
  );
}
