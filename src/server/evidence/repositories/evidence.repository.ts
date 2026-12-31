import "server-only";

import { eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { claimEvidence } from "@/db/schema/research-claims";

export type ClaimEvidenceRecord = typeof claimEvidence.$inferSelect;
export type NewClaimEvidenceRecord = typeof claimEvidence.$inferInsert;

async function createEvidence(
  data: NewClaimEvidenceRecord,
): Promise<ClaimEvidenceRecord> {
  const [record] = await db.insert(claimEvidence).values(data).returning();
  if (!record) {
    throw new Error("Failed to persist claim evidence.");
  }
  return record;
}

async function getEvidenceByClaimIds(
  claimIds: string[],
): Promise<ClaimEvidenceRecord[]> {
  if (claimIds.length === 0) {
    return [];
  }

  return db
    .select()
    .from(claimEvidence)
    .where(inArray(claimEvidence.claimId, claimIds));
}

async function getEvidenceBySourceId(
  researchSourceId: string,
): Promise<ClaimEvidenceRecord[]> {
  return db
    .select()
    .from(claimEvidence)
    .where(eq(claimEvidence.researchSourceId, researchSourceId));
}

export const evidenceRepository = {
  createEvidence,
  getEvidenceByClaimIds,
  getEvidenceBySourceId,
};
