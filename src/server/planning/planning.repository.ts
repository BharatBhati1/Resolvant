import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { researchProjects } from "@/db/schema/research-projects";
import { researchPlans } from "@/db/schema/research-plans";
import type { ResearchPlan } from "./planning.schema";

export interface CreateResearchPlanRecord {
  researchId: string;
  generatedPlan: ResearchPlan;
  planData: ResearchPlan;
  model: string;
  promptVersion: string;
}

type ResearchPlanRecord = typeof researchPlans.$inferSelect;

/**
 * Create one plan per research project.
 *
 * Returns null if a plan already exists.
 * Existing plans are never silently overwritten.
 */
async function createResearchPlan(
  input: CreateResearchPlanRecord,
): Promise<ResearchPlanRecord | null> {
  const [plan] = await db
    .insert(researchPlans)
    .values({
      researchProjectId: input.researchId,
      generatedPlan: input.generatedPlan,
      planData: input.planData,
      model: input.model,
      promptVersion: input.promptVersion,
      status: "draft",
    })
    .onConflictDoNothing({
      target: researchPlans.researchProjectId,
    })
    .returning();

  return plan ?? null;
}

/**
 * Retrieve a plan only when its research project
 * belongs to the requesting user.
 */
async function getResearchPlanByResearchId(
  researchId: string,
  userId: string,
): Promise<ResearchPlanRecord | null> {
  const [result] = await db
    .select({
      plan: researchPlans,
    })
    .from(researchPlans)
    .innerJoin(
      researchProjects,
      eq(researchPlans.researchProjectId, researchProjects.id),
    )
    .where(
      and(
        eq(researchPlans.researchProjectId, researchId),
        eq(researchProjects.userId, userId),
      ),
    )
    .limit(1);

  return result?.plan ?? null;
}

/**
 * Update the current editable plan.
 *
 * Approved plans cannot be edited.
 */
async function updateResearchPlan(
  researchId: string,
  userId: string,
  planData: ResearchPlan,
): Promise<ResearchPlanRecord | null> {
  const ownedResearchIds = db
    .select({
      id: researchProjects.id,
    })
    .from(researchProjects)
    .where(
      and(
        eq(researchProjects.id, researchId),
        eq(researchProjects.userId, userId),
      ),
    );

  const [plan] = await db
    .update(researchPlans)
    .set({
      planData,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(researchPlans.researchProjectId, researchId),
        eq(researchPlans.status, "draft"),
        inArray(researchPlans.researchProjectId, ownedResearchIds),
      ),
    )
    .returning();

  return plan ?? null;
}

/**
 * Approve a draft research plan.
 */
async function approveResearchPlan(
  researchId: string,
  userId: string,
): Promise<ResearchPlanRecord | null> {
  const ownedResearchIds = db
    .select({
      id: researchProjects.id,
    })
    .from(researchProjects)
    .where(
      and(
        eq(researchProjects.id, researchId),
        eq(researchProjects.userId, userId),
      ),
    );

  const [plan] = await db
    .update(researchPlans)
    .set({
      status: "approved",
      approvedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(researchPlans.researchProjectId, researchId),
        eq(researchPlans.status, "draft"),
        inArray(researchPlans.researchProjectId, ownedResearchIds),
      ),
    )
    .returning();

  return plan ?? null;
}

/**
 * Delete a research plan belonging to the requesting user.
 */
async function deleteResearchPlan(
  researchId: string,
  userId: string,
): Promise<{ id: string } | null> {
  const ownedResearchIds = db
    .select({
      id: researchProjects.id,
    })
    .from(researchProjects)
    .where(
      and(
        eq(researchProjects.id, researchId),
        eq(researchProjects.userId, userId),
      ),
    );

  const [deleted] = await db
    .delete(researchPlans)
    .where(
      and(
        eq(researchPlans.researchProjectId, researchId),
        inArray(researchPlans.researchProjectId, ownedResearchIds),
      ),
    )
    .returning({
      id: researchPlans.id,
    });

  return deleted ?? null;
}

export const planningRepository = {
  createResearchPlan,
  getResearchPlanByResearchId,
  updateResearchPlan,
  approveResearchPlan,
  deleteResearchPlan,
};
