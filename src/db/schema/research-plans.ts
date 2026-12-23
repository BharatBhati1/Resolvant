import { relations, sql } from "drizzle-orm";

import {
  pgTable,
  uuid,
  text,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

import { researchProjects } from "./research-projects";
import type { ResearchPlan } from "@/server/planning/planning.schema";

export const researchPlanStatuses = ["draft", "approved"] as const;

export type ResearchPlanStatus = (typeof researchPlanStatuses)[number];

export const researchPlans = pgTable(
  "research_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    researchProjectId: uuid("research_project_id")
      .notNull()
      .references(() => researchProjects.id, {
        onDelete: "cascade",
      }),

    /**
     * Original AI-generated plan.
     * This should never be overwritten by user edits.
     */
    generatedPlan: jsonb("generated_plan").$type<ResearchPlan>().notNull(),

    /**
     * Current plan version.
     * Initially identical to generatedPlan.
     * Updated when the user edits the plan.
     */
    planData: jsonb("plan_data").$type<ResearchPlan>().notNull(),

    status: text("status")
      .$type<ResearchPlanStatus>()
      .notNull()
      .default("draft"),

    model: text("model").notNull(),

    promptVersion: text("prompt_version").notNull(),

    approvedAt: timestamp("approved_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    check(
      "research_plans_status_check",
      sql`${table.status} IN ('draft', 'approved')`,
    ),

    uniqueIndex("research_plans_research_project_id_unique").on(
      table.researchProjectId,
    ),

    index("research_plans_status_idx").on(table.status),
  ],
);

export const researchPlansRelations = relations(researchPlans, ({ one }) => ({
  researchProject: one(researchProjects, {
    fields: [researchPlans.researchProjectId],
    references: [researchProjects.id],
  }),
}));
