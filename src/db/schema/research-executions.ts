import { relations, sql } from "drizzle-orm";

import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  index,
  check,
} from "drizzle-orm/pg-core";

import { researchProjects } from "./research-projects";
import { researchQueries } from "./research-queries";
import { researchSources } from "./research-sources";

export const researchExecutionStatuses = [
  "queued",
  "running",
  "completed",
  "failed",
  "cancelled",
] as const;

export type ResearchExecutionStatus =
  (typeof researchExecutionStatuses)[number];

export const researchExecutions = pgTable(
  "research_executions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    researchProjectId: uuid("research_project_id")
      .notNull()
      .references(() => researchProjects.id, {
        onDelete: "cascade",
      }),

    status: text("status")
      .$type<ResearchExecutionStatus>()
      .notNull()
      .default("queued"),

    totalQueries: integer("total_queries").notNull().default(0),

    completedQueries: integer("completed_queries").notNull().default(0),

    failedQueries: integer("failed_queries").notNull().default(0),

    totalSources: integer("total_sources").notNull().default(0),

    startedAt: timestamp("started_at"),

    completedAt: timestamp("completed_at"),

    errorMessage: text("error_message"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    check(
      "research_executions_status_check",
      sql`${table.status} IN ('queued', 'running', 'completed', 'failed', 'cancelled')`,
    ),

    check(
      "research_executions_counts_check",
      sql`
        ${table.totalQueries} >= 0
        AND ${table.completedQueries} >= 0
        AND ${table.failedQueries} >= 0
        AND ${table.totalSources} >= 0
        AND ${table.completedQueries} + ${table.failedQueries}
          <= ${table.totalQueries}
      `,
    ),

    index("research_executions_project_id_idx").on(table.researchProjectId),

    index("research_executions_project_created_idx").on(
      table.researchProjectId,
      table.createdAt,
    ),

    index("research_executions_status_idx").on(table.status),
  ],
);

export const researchExecutionsRelations = relations(
  researchExecutions,
  ({ one, many }) => ({
    researchProject: one(researchProjects, {
      fields: [researchExecutions.researchProjectId],
      references: [researchProjects.id],
    }),

    queries: many(researchQueries),
    sources: many(researchSources),
  }),
);
