import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";

import type { researchProjects } from "@/db/schema/research-projects";
import { ResearchStatusBadge } from "./research-status";

type ResearchProject = typeof researchProjects.$inferSelect;

export function ResearchCard({ research }: { research: ResearchProject }) {
  return (
    <Link
      href={`/dashboard/research/${research.id}`}
      className="group block rounded-xl border p-5 transition-colors hover:bg-accent/40"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <h3 className="truncate font-semibold group-hover:text-primary">
            {research.title}
          </h3>

          <p className="line-clamp-2 text-sm text-muted-foreground">
            {research.description || research.originalQuery}
          </p>
        </div>

        <ArrowUpRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <ResearchStatusBadge status={research.status} />

        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock3 className="size-3.5" />
          Updated {new Date(research.updatedAt).toLocaleDateString()}
        </span>
      </div>
    </Link>
  );
}
