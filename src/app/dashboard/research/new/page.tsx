import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ResearchForm } from "@/components/research/research-form";

export default function NewResearchPage() {
  return (
    <section className=" space-y-8">
      <div className="space-y-3">
        <Link
          href="/dashboard/research"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
          })}
        >
          <ArrowLeft />
          Back to Research
        </Link>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Create Research</h1>

          <p className="text-muted-foreground">
            Define your research project and the question you want to
            investigate.
          </p>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-6 sm:p-8">
        <ResearchForm />
      </div>
    </section>
  );
}
