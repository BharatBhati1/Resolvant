import "server-only";

import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { researchChunks } from "@/db/schema/research-chunks";

import type { NewResearchChunk, ResearchChunk } from "./chunk.types";

/**
 * Replace all chunks for a source inside a transaction so re-chunking
 * is idempotent and never collides with the unique (source, chunkIndex) index.
 */
async function replaceChunksForSource(
  researchSourceId: string,
  chunks: Omit<NewResearchChunk, "researchSourceId">[],
): Promise<ResearchChunk[]> {
  return db.transaction(async (tx) => {
    await tx
      .delete(researchChunks)
      .where(eq(researchChunks.researchSourceId, researchSourceId));

    if (chunks.length === 0) {
      return [];
    }

    return tx
      .insert(researchChunks)
      .values(
        chunks.map((chunk) => ({
          ...chunk,
          researchSourceId,
        })),
      )
      .returning();
  });
}

async function getChunksBySourceId(
  researchSourceId: string,
): Promise<ResearchChunk[]> {
  return db
    .select()
    .from(researchChunks)
    .where(eq(researchChunks.researchSourceId, researchSourceId))
    .orderBy(asc(researchChunks.chunkIndex));
}

async function deleteChunksBySourceId(researchSourceId: string): Promise<void> {
  await db
    .delete(researchChunks)
    .where(eq(researchChunks.researchSourceId, researchSourceId));
}

export const chunkRepository = {
  replaceChunksForSource,
  getChunksBySourceId,
  deleteChunksBySourceId,
};
