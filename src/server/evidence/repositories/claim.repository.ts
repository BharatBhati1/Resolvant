import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { researchClaims } from "@/db/schema/research-claims";
import { researchFindings } from "@/db/schema/research-findings";

export type ResearchClaim = typeof researchClaims.$inferSelect;
export type NewResearchClaim = typeof researchClaims.$inferInsert;

async function createClaim(data: NewResearchClaim): Promise<ResearchClaim> {
  const [claim] = await db.insert(researchClaims).values(data).returning();
  if (!claim) {
    throw new Error("Failed to persist research claim.");
  }
  return claim;
}

async function getClaimsByProjectId(
  researchProjectId: string,
): Promise<ResearchClaim[]> {
  return db
    .select()
    .from(researchClaims)
    .where(eq(researchClaims.researchProjectId, researchProjectId));
}

async function deleteClaimsByProjectId(
  researchProjectId: string,
): Promise<void> {
  await db
    .delete(researchClaims)
    .where(eq(researchClaims.researchProjectId, researchProjectId));
}

async function replaceProjectAnalysisData(
  researchProjectId: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .delete(researchFindings)
      .where(eq(researchFindings.researchProjectId, researchProjectId));
    await tx
      .delete(researchClaims)
      .where(eq(researchClaims.researchProjectId, researchProjectId));
  });
}

export const claimRepository = {
  createClaim,
  getClaimsByProjectId,
  deleteClaimsByProjectId,
  replaceProjectAnalysisData,
};
