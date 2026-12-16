import { CalendarDays, Clock3, Fingerprint } from "lucide-react";

import type { researchProjects } from "@/db/schema/research-projects";
import { ResearchStatusBadge } from "./research-status";

type ResearchProject = typeof researchProjects.$inferSelect;

interface ResearchMetadataProps {
  research: Pick<ResearchProject, "id" | "status" | "createdAt" | "updatedAt">;
}

export function ResearchMetadata({ research }: ResearchMetadataProps) {
  return (
    <section className="rounded-xl border p-6">
      <h2 className="text-lg font-semibold">Research Information</h2>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Fingerprint className="size-4" />
            Research ID
          </p>

          <p className="break-all font-mono text-xs">{research.id}</p>
        </div>

        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Current Status</p>

          <ResearchStatusBadge status={research.status} />
        </div>

        <div className="space-y-2">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="size-4" />
            Created At
          </p>

          <p className="text-sm font-medium">
            {new Date(research.createdAt).toLocaleString()}
          </p>
        </div>

        <div className="space-y-2">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock3 className="size-4" />
            Last Updated
          </p>

          <p className="text-sm font-medium">
            {new Date(research.updatedAt).toLocaleString()}
          </p>
        </div>
      </div>
    </section>
  );
}
