import { relations, sql } from "drizzle-orm";

import {
  pgTable,
  uuid,
  text,
  timestamp,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

import { researchProjects } from "./research-projects";

export const sourceStatuses = [
  "discovered",
  "fetching",
  "extracted",
  "failed",
] as const;

export type SourceStatus = (typeof sourceStatuses)[number];

export const researchSources = pgTable(
  "research_sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    researchProjectId: uuid("research_project_id")
      .notNull()
      .references(() => researchProjects.id, {
        onDelete: "cascade",
      }),

    url: text("url").notNull(),

    canonicalUrl: text("canonical_url").notNull(),

    title: text("title").notNull(),

    domain: text("domain").notNull(),

    snippet: text("snippet"),

    publishedAt: timestamp("published_at"),

    extractedContent: text("extracted_content"),

    contentHash: text("content_hash"),

    fetchedAt: timestamp("fetched_at"),

    extractionVersion: text("extraction_version"),

    errorMessage: text("error_message"),

    status: text("status")
      .$type<SourceStatus>()
      .notNull()
      .default("discovered"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    check(
      "research_sources_status_check",
      sql`${table.status} IN ('discovered', 'fetching', 'extracted', 'failed')`,
    ),

    uniqueIndex("research_sources_project_canonical_unique").on(
      table.researchProjectId,
      table.canonicalUrl,
    ),

    index("research_sources_project_id_idx").on(table.researchProjectId),

    index("research_sources_status_idx").on(table.status),
  ],
);

export const researchSourcesRelations = relations(
  researchSources,
  ({ one }) => ({
    researchProject: one(researchProjects, {
      fields: [researchSources.researchProjectId],
      references: [researchProjects.id],
    }),
  }),
);
