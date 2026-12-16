import Link from "next/link";
import { ArrowLeft, CalendarDays, Clock3, Pencil } from "lucide-react";

import type { researchProjects } from "@/db/schema/research-projects";
import { buttonVariants } from "@/components/ui/button";
import { ResearchStatusBadge } from "./research-status";

type ResearchProject = typeof researchProjects.$inferSelect;

interface ResearchDetailsHeaderProps {
  research: Pick<
    ResearchProject,
    "id" | "title" | "status" | "createdAt" | "updatedAt"
  >;
}

export function ResearchDetailsHeader({
  research,
}: ResearchDetailsHeaderProps) {
  const createdAt = new Date(research.createdAt);
  const updatedAt = new Date(research.updatedAt);

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/research"
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
        })}
      >
        <ArrowLeft className="size-4" />
        Back to Research
      </Link>

      <div className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-sm text-muted-foreground">Research Workspace</p>

            <h1 className="wrap-break-word text-3xl font-bold tracking-tight">
              {research.title}
            </h1>
          </div>
          <div className="flex items-center gap-6">
            <Link
              href={`/dashboard/research/${research.id}/edit`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Pencil className="h-5 w-5 mr-1" />
              Edit
            </Link>
            <ResearchStatusBadge status={research.status} />
          </div>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <CalendarDays className="size-4" />
            Created {createdAt.toLocaleDateString()}
          </span>

          <span className="flex items-center gap-2">
            <Clock3 className="size-4" />
            Updated {updatedAt.toLocaleDateString()}
          </span>
        </div>
      </div>
    </div>
  );
}
