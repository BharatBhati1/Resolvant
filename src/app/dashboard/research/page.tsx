import Link from "next/link";
import { Plus, FlaskConical } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export default function ResearchPage() {
  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Research</h1>

          <p className="text-muted-foreground">
            Create and manage your research projects.
          </p>
        </div>

        <Link
          href="/dashboard/research/new"
          className={buttonVariants({ variant: "default" })}
        >
          <Plus />
          New Research
        </Link>
      </div>

      <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
        <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-muted">
          <FlaskConical className="size-7 text-muted-foreground" />
        </div>
        <h2 className="text-lg font-semibold">Your research starts here</h2>
        <p className="mt-2 mb-2 max-w-md text-sm text-muted-foreground">
          Create your first research project to begin organizing questions,
          sources, evidence and findings.
        </p>
        <Link
          href="/dashboard/research/new"
          className={buttonVariants({ variant: "default" })}
        >
          <Plus />
          Create your first research
        </Link>
      </div>
    </section>
  );
}
