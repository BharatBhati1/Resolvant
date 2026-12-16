import Link from "next/link";
import { SearchX } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export function ResearchNoResults() {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted">
        <SearchX className="size-6 text-muted-foreground" />
      </div>

      <h2 className="text-lg font-semibold">No matching research found</h2>

      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Try changing your search term or filters to find your research projects.
      </p>

      <Link
        href="/dashboard/research"
        className={`${buttonVariants({ variant: "outline" })} mt-5`}
      >
        Clear filters
      </Link>
    </div>
  );
}
