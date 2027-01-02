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

const relationshipLabels: Record<string, string> = {
  SUPPORTING: "Supporting",
  CONTRADICTING: "Contradicting",
  PARTIAL: "Partial",
  CONTEXTUAL: "Contextual",
  INSUFFICIENT: "Insufficient",
};

export function renderReportMarkdown(params: {
  title: string;
  version: number;
  executiveSummary: string;
  sections: ReportSectionContent[];
  openConflicts: string[];
  evidenceById: Map<string, ReportEvidenceFootnote>;
  includeDebugIds?: boolean;
}): string {
  const refNumberById = new Map<string, number>();
  const orderedRefs: { num: number; ev: ReportEvidenceFootnote }[] = [];

  function getRefNumber(id: string): number | null {
    const ev = params.evidenceById.get(id);
    if (!ev) return null;

    const existing = refNumberById.get(id);
    if (existing !== undefined) return existing;

    const next = orderedRefs.length + 1;
    refNumberById.set(id, next);
    orderedRefs.push({ num: next, ev });
    return next;
  }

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
      const citations = section.evidenceIds
        .map((id) => {
          const num = getRefNumber(id);
          if (num === null) return null;
          return `[[${num}]](#ref-${num})`;
        })
        .filter((item): item is string => item !== null);

      if (citations.length > 0) {
        lines.push(`**Sources:** ${citations.join(" ")}`, "");
      }
    }
  });

  if (params.openConflicts.length > 0) {
    lines.push("## Unresolved Disagreements", "");
    for (const conflict of params.openConflicts) {
      lines.push(`- ${conflict}`);
    }
    lines.push("");
  }

  if (orderedRefs.length > 0) {
    lines.push("## References", "");
    for (const { num, ev } of orderedRefs) {
      const label = relationshipLabels[ev.relationship] ?? ev.relationship;
      const sourceLabel = ev.sourceUrl
        ? `[${ev.sourceTitle}](${ev.sourceUrl})`
        : ev.sourceTitle;
      const domainSuffix = ev.sourceDomain ? ` — ${ev.sourceDomain}` : "";
      const debugSuffix = params.includeDebugIds ? ` \`${ev.id}\`` : "";

      lines.push(
        `<a id="ref-${num}"></a>`,
        `**[${num}]** ${sourceLabel}${domainSuffix} (${label})${debugSuffix}`,
        `> "${ev.excerpt}"`,
        "",
      );
    }
  }

  return lines.join("\n").trimEnd() + "\n";
}
