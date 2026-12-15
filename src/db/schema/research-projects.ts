import { relations, sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  text,
  timestamp,
  index,
  check,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

export const researchStatuses = [
  "draft",
  "queued",
  "running",
  "completed",
  "failed",
  "cancelled",
] as const;

export type ResearchStatus = (typeof researchStatuses)[number];

export const researchProjects = pgTable(
  "research_projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),

    title: text("title").notNull(),

    description: text("description"),

    originalQuery: text("original_query").notNull(),

    status: text("status").$type<ResearchStatus>().notNull().default("draft"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    check(
      "research_projects_status_check",
      sql`${table.status} IN ('draft', 'queued', 'running', 'completed', 'failed', 'cancelled')`,
    ),

    index("research_projects_user_id_idx").on(table.userId),

    index("research_projects_user_status_idx").on(table.userId, table.status),

    index("research_projects_user_updated_at_idx").on(
      table.userId,
      table.updatedAt,
    ),
  ],
);

export const researchProjectsRelations = relations(
  researchProjects,
  ({ one }) => ({
    user: one(user, {
      fields: [researchProjects.userId],
      references: [user.id],
    }),
  }),
);
