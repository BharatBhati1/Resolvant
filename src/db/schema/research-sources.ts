import { sql } from "drizzle-orm";

import {
  pgTable,
  uuid,
  text,
  timestamp,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

import { researchExecutions } from "./research-executions";

export const researchSources = pgTable(
  "research_sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    executionId: uuid("execution_id")
      .notNull()
      .references(() => researchExecutions.id, {
        onDelete: "cascade",
      }),

    title: text("title").notNull(),

    url: text("url").notNull(),

    canonicalUrl: text("canonical_url").notNull(),

    domain: text("domain").notNull(),

    snippet: text("snippet"),

    publishedAt: timestamp("published_at"),

    discoveredAt: timestamp("discovered_at").defaultNow().notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    check(
      "research_sources_url_check",
      sql`${table.url} <> '' AND ${table.canonicalUrl} <> ''`,
    ),

    uniqueIndex("research_sources_execution_canonical_url_unique").on(
      table.executionId,
      table.canonicalUrl,
    ),

    index("research_sources_execution_id_idx").on(table.executionId),

    index("research_sources_domain_idx").on(table.domain),
  ],
);
