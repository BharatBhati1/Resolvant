import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import {
  findingEvidence,
  researchFindings,
  type FindingStatus,
} from "@/db/schema/research-findings";

export type ResearchFinding = typeof researchFindings.$inferSelect;

export interface CreateFindingInput {
  researchProjectId: string;
  subQuestion: string;
  content: string;
  status: FindingStatus;
  evidenceIds: string[];
}

async function createFindingWithEvidence(
  input: CreateFindingInput,
): Promise<ResearchFinding> {
  return db.transaction(async (tx) => {
    const [finding] = await tx
      .insert(researchFindings)
      .values({
        researchProjectId: input.researchProjectId,
        subQuestion: input.subQuestion,
        content: input.content,
        status: input.status,
      })
      .returning();

    if (!finding) {
      throw new Error("Failed to persist research finding.");
    }

    const uniqueEvidenceIds = [...new Set(input.evidenceIds)];
    if (uniqueEvidenceIds.length > 0) {
      await tx.insert(findingEvidence).values(
        uniqueEvidenceIds.map((evidenceId) => ({
          findingId: finding.id,
          evidenceId,
        })),
      );
    }

    return finding;
  });
}

async function getFindingsByProjectId(
  researchProjectId: string,
): Promise<ResearchFinding[]> {
  return db
    .select()
    .from(researchFindings)
    .where(eq(researchFindings.researchProjectId, researchProjectId));
}

async function deleteFindingsByProjectId(
  researchProjectId: string,
): Promise<void> {
  await db
    .delete(researchFindings)
    .where(eq(researchFindings.researchProjectId, researchProjectId));
}

export const findingRepository = {
  createFindingWithEvidence,
  getFindingsByProjectId,
  deleteFindingsByProjectId,
};
