import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { researchProjects } from "./research-projects";

export const sourceStatusEnum = pgEnum("source_status", [
  "DISCOVERED",
  "FETCHED",
  "EXTRACTED",
  "FAILED",
]);

export const sources = pgTable(
  "sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    researchProjectId: uuid("research_project_id")
      .notNull()
      .references(() => researchProjects.id, {
        onDelete: "cascade",
      }),

    url: varchar("url", { length: 4096 }).notNull(),

    canonicalUrl: varchar("canonical_url", {
      length: 4096,
    }).notNull(),

    title: varchar("title", { length: 1000 }).notNull(),

    domain: varchar("domain", { length: 255 }).notNull(),

    description: text("description"),

    provider: varchar("provider", {
      length: 100,
    }).notNull(),

    extractedContent: text("extracted_content"),

    publishedAt: timestamp("published_at", {
      withTimezone: true,
      mode: "date",
    }),

    fetchedAt: timestamp("fetched_at", {
      withTimezone: true,
      mode: "date",
    }),

    contentHash: varchar("content_hash", {
      length: 128,
    }),

    status: sourceStatusEnum("status").notNull().default("DISCOVERED"),

    errorMessage: varchar("error_message", {
      length: 2000,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "date",
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "date",
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("sources_project_canonical_url_unique").on(
      table.researchProjectId,
      table.canonicalUrl,
    ),

    index("sources_project_id_idx").on(table.researchProjectId),

    index("sources_project_status_idx").on(
      table.researchProjectId,
      table.status,
    ),

    index("sources_domain_idx").on(table.domain),
  ],
);

export type Source = typeof sources.$inferSelect;

export type NewSource = typeof sources.$inferInsert;
