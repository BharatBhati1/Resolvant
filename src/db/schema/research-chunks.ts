import { relations, sql } from "drizzle-orm";

import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

import { researchSources } from "./research-sources";

export const researchChunks = pgTable(
  "research_chunks",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    researchSourceId: uuid("research_source_id")
      .notNull()
      .references(() => researchSources.id, {
        onDelete: "cascade",
      }),

    chunkIndex: integer("chunk_index").notNull(),

    content: text("content").notNull(),

    heading: text("heading"),

    startOffset: integer("start_offset").notNull(),

    endOffset: integer("end_offset").notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    check("research_chunks_index_check", sql`${table.chunkIndex} >= 0`),

    check("research_chunks_start_offset_check", sql`${table.startOffset} >= 0`),

    check(
      "research_chunks_end_offset_check",
      sql`${table.endOffset} > ${table.startOffset}`,
    ),

    uniqueIndex("research_chunks_source_index_unique").on(
      table.researchSourceId,
      table.chunkIndex,
    ),

    index("research_chunks_source_id_idx").on(table.researchSourceId),
  ],
);

export const researchChunksRelations = relations(researchChunks, ({ one }) => ({
  researchSource: one(researchSources, {
    fields: [researchChunks.researchSourceId],
    references: [researchSources.id],
  }),
}));
