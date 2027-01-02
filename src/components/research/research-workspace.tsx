import type { researchProjects } from "@/db/schema/research-projects";

import { ResearchDetailsHeader } from "./research-details-header";
import { ResearchOverview } from "./research-overview";
import { ResearchMetadata } from "./research-metadata";
import { ResearchDeleteDialog } from "./research-delete-dialog";
import { ResearchPlanningSection } from "./planning/research-planning-section";
import { ResearchExecutionSection } from "./research-execution-section";
import { EvidenceExplorerSection } from "./evidence/evidence-explorer-section";
import { ReportViewerSection } from "./report/report-viewer-section";

type ResearchProject = typeof researchProjects.$inferSelect;

export function ResearchWorkspace({ research }: { research: ResearchProject }) {
  return (
    <div className="space-y-8">
      <ResearchDetailsHeader research={research} />

      <ResearchOverview
        originalQuery={research.originalQuery}
        description={research.description}
      />

      <ResearchPlanningSection researchId={research.id} />

      <ResearchExecutionSection researchId={research.id} />

      {/* <ResearchSourcesSection researchId={research.id} /> */}

      <EvidenceExplorerSection researchId={research.id} />

      <ReportViewerSection researchId={research.id} />

      <ResearchMetadata research={research} />

      <ResearchDeleteDialog
        researchId={research.id}
        researchTitle={research.title}
      />
    </div>
  );
}
