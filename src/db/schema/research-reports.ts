import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { claimEvidence } from "./research-claims";
import { researchProjects } from "./research-projects";

export interface ReportSectionContent {
  heading: string;
  subQuestion: string | null;
  summary: string;
  evidenceIds: string[];
  limitations: string[];
}

export const researchReports = pgTable(
  "research_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    researchProjectId: uuid("research_project_id")
      .notNull()
      .references(() => researchProjects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    executiveSummary: text("executive_summary").notNull(),
    sections: jsonb("sections").$type<ReportSectionContent[]>().notNull(),
    openConflicts: jsonb("open_conflicts").$type<string[]>().notNull(),
    version: integer("version").default(1).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    check("research_reports_version_check", sql`${table.version} >= 1`),
    index("research_reports_project_id_idx").on(table.researchProjectId),
  ],
);

export const reportCitations = pgTable(
  "report_citations",
  {
    reportId: uuid("report_id")
      .notNull()
      .references(() => researchReports.id, { onDelete: "cascade" }),
    evidenceId: uuid("evidence_id")
      .notNull()
      .references(() => claimEvidence.id, { onDelete: "cascade" }),
    sectionIndex: integer("section_index").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.reportId, table.evidenceId, table.sectionIndex],
    }),
    index("report_citations_evidence_id_idx").on(table.evidenceId),
  ],
);

export const researchReportsRelations = relations(
  researchReports,
  ({ one, many }) => ({
    researchProject: one(researchProjects, {
      fields: [researchReports.researchProjectId],
      references: [researchProjects.id],
    }),
    citations: many(reportCitations),
  }),
);
