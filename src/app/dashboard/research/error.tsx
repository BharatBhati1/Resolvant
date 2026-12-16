"use client";

import { buttonVariants } from "@/components/ui/button";

export default function ResearchError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="flex min-h-72 flex-col items-center justify-center text-center">
      <h2 className="text-xl font-semibold">Unable to load research</h2>

      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Something went wrong while loading your research projects. Please try
        again.
      </p>

      <button
        type="button"
        onClick={reset}
        className={`${buttonVariants({ variant: "default" })} mt-5`}
      >
        Try again
      </button>
    </section>
  );
}
