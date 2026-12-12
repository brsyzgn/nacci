"use client";

import { Button } from "@/components/ui/Button";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="grid min-h-[80svh] place-items-center bg-pearl px-[var(--gutter)] pb-24 pt-40 text-center" role="alert">
      <div>
        <p className="eyebrow mb-8 text-champagne-deep">Diamond&amp;Luxury</p>
        <h1 className="display-lg mx-auto mb-6 max-w-2xl text-balance">Something went wrong.</h1>
        <p className="mx-auto mb-12 max-w-md font-light text-mute">Please try again, or return to The Atelier.</p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </section>
  );
}
