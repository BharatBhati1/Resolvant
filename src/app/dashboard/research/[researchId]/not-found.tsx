import Link from "next/link";
import { FileQuestion, ArrowLeft } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export default function ResearchNotFound() {
  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-muted">
        <FileQuestion className="size-8 text-muted-foreground" />
      </div>

      <h1 className="mt-6 text-2xl font-bold">Research not found</h1>

      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        This research project may have been deleted or you may not have
        permission to access it.
      </p>

      <Link
        href="/dashboard/research"
        className={`${buttonVariants({ variant: "default" })} mt-6`}
      >
        <ArrowLeft />
        Back to Research
      </Link>
    </section>
  );
}
