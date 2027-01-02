import "server-only";

import { desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  reportCitations,
  researchReports,
  type ReportSectionContent,
} from "@/db/schema/research-reports";
import type { ValidatedCitation } from "../validation/citation-validator";

export type ResearchReport = typeof researchReports.$inferSelect;

export interface CreateReportWithCitationsInput {
  researchProjectId: string;
  title: string;
  executiveSummary: string;
  sections: ReportSectionContent[];
  openConflicts: string[];
  citations: ValidatedCitation[];
}

async function createReportWithCitations(
  input: CreateReportWithCitationsInput,
): Promise<ResearchReport> {
  return db.transaction(async (tx) => {
    const [latest] = await tx
      .select({ version: researchReports.version })
      .from(researchReports)
      .where(eq(researchReports.researchProjectId, input.researchProjectId))
      .orderBy(desc(researchReports.version))
      .limit(1);

    const nextVersion = (latest?.version ?? 0) + 1;

    const [report] = await tx
      .insert(researchReports)
      .values({
        researchProjectId: input.researchProjectId,
        title: input.title,
        executiveSummary: input.executiveSummary,
        sections: input.sections,
        openConflicts: input.openConflicts,
        version: nextVersion,
      })
      .returning();

    if (!report) {
      throw new Error("Failed to persist research report.");
    }

    const uniqueCitations = Array.from(
      new Map(
        input.citations.map((citation) => [
          `${citation.sectionIndex}:${citation.evidenceId}`,
          citation,
        ]),
      ).values(),
    );

    if (uniqueCitations.length > 0) {
      await tx.insert(reportCitations).values(
        uniqueCitations.map((citation) => ({
          reportId: report.id,
          evidenceId: citation.evidenceId,
          sectionIndex: citation.sectionIndex,
        })),
      );
    }

    return report;
  });
}

async function getLatestReportByProjectId(
  researchProjectId: string,
): Promise<ResearchReport | null> {
  const [report] = await db
    .select()
    .from(researchReports)
    .where(eq(researchReports.researchProjectId, researchProjectId))
    .orderBy(desc(researchReports.version))
    .limit(1);

  return report ?? null;
}

async function getReportCitations(reportId: string) {
  return db
    .select()
    .from(reportCitations)
    .where(eq(reportCitations.reportId, reportId))
    .orderBy(sql`${reportCitations.sectionIndex} ASC`);
}

export const reportRepository = {
  createReportWithCitations,
  getLatestReportByProjectId,
  getReportCitations,
};
