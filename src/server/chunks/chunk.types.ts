import type { InferInsertModel, InferSelectModel } from "drizzle-orm";

import type { researchChunks } from "@/db/schema/research-chunks";

export type ResearchChunk = InferSelectModel<typeof researchChunks>;

export type NewResearchChunk = InferInsertModel<typeof researchChunks>;

export type ChunkInput = {
  sourceId: string;
  content: string;
};

export type ChunkResult = {
  chunkIndex: number;
  content: string;
  heading: string | null;
  startOffset: number;
  endOffset: number;
};
