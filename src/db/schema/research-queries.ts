import { sql } from "drizzle-orm";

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

import { researchExecutions } from "./research-executions";

export const researchQueryStatuses = [
  "queued",
  "running",
  "completed",
  "failed",
] as const;

export type ResearchQueryStatus = (typeof researchQueryStatuses)[number];

export const researchQueries = pgTable(
  "research_queries",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    executionId: uuid("execution_id")
      .notNull()
      .references(() => researchExecutions.id, {
        onDelete: "cascade",
      }),

    query: text("query").notNull(),

    position: integer("position").notNull(),

    status: text("status")
      .$type<ResearchQueryStatus>()
      .notNull()
      .default("queued"),

    attempts: integer("attempts").notNull().default(0),

    resultsCount: integer("results_count").notNull().default(0),

    errorMessage: text("error_message"),

    startedAt: timestamp("started_at"),

    completedAt: timestamp("completed_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    check(
      "research_queries_status_check",
      sql`${table.status} IN ('queued', 'running', 'completed', 'failed')`,
    ),

    check(
      "research_queries_counts_check",
      sql`
        ${table.position} >= 0
        AND ${table.attempts} >= 0
        AND ${table.resultsCount} >= 0
      `,
    ),

    uniqueIndex("research_queries_execution_position_unique").on(
      table.executionId,
      table.position,
    ),

    index("research_queries_execution_id_idx").on(table.executionId),

    index("research_queries_execution_status_idx").on(
      table.executionId,
      table.status,
    ),
  ],
);
