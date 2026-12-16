import Link from "next/link";
import { FlaskConical, Plus } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export function ResearchEmptyState() {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
      <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-muted">
        <FlaskConical className="size-7 text-muted-foreground" />
      </div>

      <h2 className="text-lg font-semibold">Your research starts here</h2>

      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Create your first research project to organize questions, sources,
        evidence and findings.
      </p>

      <Link
        href="/dashboard/research/new"
        className={`${buttonVariants({ variant: "default" })} mt-5`}
      >
        <Plus />
        Create your first research
      </Link>
    </div>
  );
}
