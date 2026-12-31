import "server-only";

import { chunkInputSchema, chunkResultsSchema } from "./chunk.schema";
import { chunkRepository } from "./chunk.repository";
import { chunkContent, type ChunkerOptions } from "./chunker";
import type { ChunkInput, ResearchChunk } from "./chunk.types";

type ChunkRepository = Pick<
  typeof chunkRepository,
  "replaceChunksForSource" | "getChunksBySourceId" | "deleteChunksBySourceId"
>;

export interface ChunkServiceOptions extends ChunkerOptions {
  repository?: ChunkRepository;
  chunker?: typeof chunkContent;
}

export interface ChunkSourceResult {
  sourceId: string;
  chunkCount: number;
  chunks: ResearchChunk[];
}

export async function chunkAndStoreSource(
  input: ChunkInput,
  options: ChunkServiceOptions = {},
): Promise<ChunkSourceResult> {
  const parsed = chunkInputSchema.parse(input);

  const repository = options.repository ?? chunkRepository;
  const runChunker = options.chunker ?? chunkContent;

  const rawChunks = runChunker(parsed.content, {
    maxChunkSize: options.maxChunkSize,
  });

  const validatedChunks = chunkResultsSchema.parse(rawChunks);

  const savedChunks = await repository.replaceChunksForSource(
    parsed.sourceId,
    validatedChunks.map((chunk) => ({
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      heading: chunk.heading,
      startOffset: chunk.startOffset,
      endOffset: chunk.endOffset,
    })),
  );

  return {
    sourceId: parsed.sourceId,
    chunkCount: savedChunks.length,
    chunks: savedChunks,
  };
}

export async function getSourceChunks(
  researchSourceId: string,
  repository: ChunkRepository = chunkRepository,
): Promise<ResearchChunk[]> {
  return repository.getChunksBySourceId(researchSourceId);
}
