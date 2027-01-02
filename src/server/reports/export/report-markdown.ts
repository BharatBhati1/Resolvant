import "server-only";

import type { ReportSectionContent } from "@/db/schema/research-reports";

export interface ReportEvidenceFootnote {
  id: string;
  relationship: string;
  excerpt: string;
  sourceTitle: string;
  sourceUrl: string | null;
  sourceDomain: string | null;
}

export function renderReportMarkdown(params: {
  title: string;
  version: number;
  executiveSummary: string;
  sections: ReportSectionContent[];
  openConflicts: string[];
  evidenceById: Map<string, ReportEvidenceFootnote>;
}): string {
  const lines: string[] = [
    `# ${params.title}`,
    "",
    `_Report version ${params.version}_`,
    "",
    "## Executive Summary",
    "",
    params.executiveSummary,
    "",
  ];

  params.sections.forEach((section, index) => {
    lines.push(`## ${index + 1}. ${section.heading}`, "");
    if (section.subQuestion) {
      lines.push(`**Sub-question:** ${section.subQuestion}`, "");
    }
    lines.push(section.summary, "");

    if (section.limitations.length > 0) {
      lines.push("### Limitations & Context", "");
      for (const limitation of section.limitations) {
        lines.push(`- ${limitation}`);
      }
      lines.push("");
    }

    if (section.evidenceIds.length > 0) {
      lines.push("### Citations", "");
      for (const id of section.evidenceIds) {
        const ev = params.evidenceById.get(id);
        if (!ev) continue;
        const sourceLabel = ev.sourceUrl
          ? `[${ev.sourceTitle}](${ev.sourceUrl})`
          : ev.sourceTitle;
        const domainSuffix = ev.sourceDomain ? ` (${ev.sourceDomain})` : "";
        lines.push(
          `- \`${id}\` [${ev.relationship}] — ${sourceLabel}${domainSuffix}: "${ev.excerpt}"`,
        );
      }
      lines.push("");
    }
  });

  if (params.openConflicts.length > 0) {
    lines.push("## Unresolved Disagreements", "");
    for (const conflict of params.openConflicts) {
      lines.push(`- ${conflict}`);
    }
    lines.push("");
  }

  return lines.join("\n").trimEnd() + "\n";
}
