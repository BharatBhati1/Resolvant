import {
  pgTable,
  uuid,
  timestamp,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";

import { researchQueries } from "./research-queries";
import { researchSources } from "./research-sources";

export const researchSourceQueries = pgTable(
  "research_source_queries",
  {
    sourceId: uuid("source_id")
      .notNull()
      .references(() => researchSources.id, {
        onDelete: "cascade",
      }),

    queryId: uuid("query_id")
      .notNull()
      .references(() => researchQueries.id, {
        onDelete: "cascade",
      }),

    discoveredAt: timestamp("discovered_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.sourceId, table.queryId],
    }),

    index("research_source_queries_query_id_idx").on(table.queryId),
  ],
);
