import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { researchChunks } from "./research-chunks";
import { researchProjects } from "./research-projects";
import { researchSources } from "./research-sources";

export const evidenceRelationships = [
  "SUPPORTING",
  "CONTRADICTING",
  "PARTIAL",
  "CONTEXTUAL",
  "INSUFFICIENT",
] as const;

export type EvidenceRelationship = (typeof evidenceRelationships)[number];

export const researchClaims = pgTable(
  "research_claims",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    researchProjectId: uuid("research_project_id")
      .notNull()
      .references(() => researchProjects.id, {
        onDelete: "cascade",
      }),

    subQuestion: text("sub_question").notNull(),

    text: text("text").notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("research_claims_project_id_idx").on(table.researchProjectId),
  ],
);

export const claimEvidence = pgTable(
  "claim_evidence",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    claimId: uuid("claim_id")
      .notNull()
      .references(() => researchClaims.id, {
        onDelete: "cascade",
      }),

    researchSourceId: uuid("research_source_id")
      .notNull()
      .references(() => researchSources.id, {
        onDelete: "cascade",
      }),

    researchChunkId: uuid("research_chunk_id")
      .notNull()
      .references(() => researchChunks.id, {
        onDelete: "cascade",
      }),

    excerpt: text("excerpt").notNull(),

    relationship: text("relationship").$type<EvidenceRelationship>().notNull(),

    startOffset: integer("start_offset").notNull(),

    endOffset: integer("end_offset").notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    check(
      "claim_evidence_relationship_check",
      sql`${table.relationship} IN ('SUPPORTING', 'CONTRADICTING', 'PARTIAL', 'CONTEXTUAL', 'INSUFFICIENT')`,
    ),
    check("claim_evidence_start_offset_check", sql`${table.startOffset} >= 0`),
    check(
      "claim_evidence_end_offset_check",
      sql`${table.endOffset} > ${table.startOffset}`,
    ),
    index("claim_evidence_claim_id_idx").on(table.claimId),
    index("claim_evidence_source_id_idx").on(table.researchSourceId),
    index("claim_evidence_chunk_id_idx").on(table.researchChunkId),
  ],
);

export const researchClaimsRelations = relations(
  researchClaims,
  ({ one, many }) => ({
    researchProject: one(researchProjects, {
      fields: [researchClaims.researchProjectId],
      references: [researchProjects.id],
    }),
    evidence: many(claimEvidence),
  }),
);

export const claimEvidenceRelations = relations(claimEvidence, ({ one }) => ({
  claim: one(researchClaims, {
    fields: [claimEvidence.claimId],
    references: [researchClaims.id],
  }),
  researchSource: one(researchSources, {
    fields: [claimEvidence.researchSourceId],
    references: [researchSources.id],
  }),
  researchChunk: one(researchChunks, {
    fields: [claimEvidence.researchChunkId],
    references: [researchChunks.id],
  }),
}));
