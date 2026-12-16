import type { researchProjects } from "@/db/schema/research-projects";

import { ResearchDetailsHeader } from "./research-details-header";
import { ResearchOverview } from "./research-overview";
import { ResearchMetadata } from "./research-metadata";

type ResearchProject = typeof researchProjects.$inferSelect;

export function ResearchWorkspace({ research }: { research: ResearchProject }) {
  return (
    <div className="space-y-8">
      <ResearchDetailsHeader research={research} />

      <ResearchOverview
        originalQuery={research.originalQuery}
        description={research.description}
      />

      <ResearchMetadata research={research} />
    </div>
  );
}
