import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { claimEvidence } from "./research-claims";
import { researchProjects } from "./research-projects";

export const findingStatuses = [
  "SUPPORTED",
  "PARTIALLY_SUPPORTED",
  "CONFLICTING",
  "INSUFFICIENT_EVIDENCE",
] as const;

export type FindingStatus = (typeof findingStatuses)[number];

export const researchFindings = pgTable(
  "research_findings",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    researchProjectId: uuid("research_project_id")
      .notNull()
      .references(() => researchProjects.id, {
        onDelete: "cascade",
      }),

    subQuestion: text("sub_question").notNull(),

    content: text("content").notNull(),

    status: text("status").$type<FindingStatus>().notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    check(
      "research_findings_status_check",
      sql`${table.status} IN ('SUPPORTED', 'PARTIALLY_SUPPORTED', 'CONFLICTING', 'INSUFFICIENT_EVIDENCE')`,
    ),
    index("research_findings_project_id_idx").on(table.researchProjectId),
  ],
);

export const findingEvidence = pgTable(
  "finding_evidence",
  {
    findingId: uuid("finding_id")
      .notNull()
      .references(() => researchFindings.id, {
        onDelete: "cascade",
      }),

    evidenceId: uuid("evidence_id")
      .notNull()
      .references(() => claimEvidence.id, {
        onDelete: "cascade",
      }),
  },
  (table) => [
    primaryKey({ columns: [table.findingId, table.evidenceId] }),
    index("finding_evidence_evidence_id_idx").on(table.evidenceId),
  ],
);

export const researchFindingsRelations = relations(
  researchFindings,
  ({ one, many }) => ({
    researchProject: one(researchProjects, {
      fields: [researchFindings.researchProjectId],
      references: [researchProjects.id],
    }),
    evidenceLinks: many(findingEvidence),
  }),
);

export const findingEvidenceRelations = relations(
  findingEvidence,
  ({ one }) => ({
    finding: one(researchFindings, {
      fields: [findingEvidence.findingId],
      references: [researchFindings.id],
    }),
    evidence: one(claimEvidence, {
      fields: [findingEvidence.evidenceId],
      references: [claimEvidence.id],
    }),
  }),
);
