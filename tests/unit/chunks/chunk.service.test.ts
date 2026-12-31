import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/chunks/chunk.repository", () => ({
  chunkRepository: {
    replaceChunksForSource: vi.fn(),
    getChunksBySourceId: vi.fn(),
    deleteChunksBySourceId: vi.fn(),
  },
}));

import type { ResearchChunk } from "@/server/chunks/chunk.types";
import {
  chunkAndStoreSource,
  getSourceChunks,
} from "@/server/chunks/chunk.service";

const SOURCE_ID = "11111111-1111-4111-8111-111111111111";

function createStoredChunk(
  overrides: Partial<ResearchChunk> = {},
): ResearchChunk {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    researchSourceId: SOURCE_ID,
    chunkIndex: 0,
    content: "Self-hosted deployment is supported via Docker.",
    heading: "Deployment",
    startOffset: 0,
    endOffset: 46,
    createdAt: new Date("2026-12-31T00:00:00.000Z"),
    ...overrides,
  };
}

function createMockRepository() {
  return {
    replaceChunksForSource: vi.fn<() => Promise<ResearchChunk[]>>(
      async () => [],
    ),
    getChunksBySourceId: vi.fn<() => Promise<ResearchChunk[]>>(async () => []),
    deleteChunksBySourceId: vi.fn(async () => undefined),
  };
}

describe("chunk.service", () => {
  describe("chunkAndStoreSource", () => {
    it("chunks content, validates output, and persists chunks via repository", async () => {
      const repository = createMockRepository();
      const stored = [createStoredChunk()];
      repository.replaceChunksForSource.mockResolvedValueOnce(stored);

      const chunker = vi.fn(() => [
        {
          chunkIndex: 0,
          content: "Self-hosted deployment is supported via Docker.",
          heading: "Deployment",
          startOffset: 0,
          endOffset: 46,
        },
      ]);

      const result = await chunkAndStoreSource(
        {
          sourceId: SOURCE_ID,
          content: "  Self-hosted deployment is supported via Docker.  ",
        },
        {
          repository,
          chunker,
          maxChunkSize: 800,
        },
      );

      expect(chunker).toHaveBeenCalledWith(
        "Self-hosted deployment is supported via Docker.",
        { maxChunkSize: 800 },
      );
      expect(repository.replaceChunksForSource).toHaveBeenCalledWith(
        SOURCE_ID,
        [
          {
            chunkIndex: 0,
            content: "Self-hosted deployment is supported via Docker.",
            heading: "Deployment",
            startOffset: 0,
            endOffset: 46,
          },
        ],
      );
      expect(result).toEqual({
        sourceId: SOURCE_ID,
        chunkCount: 1,
        chunks: stored,
      });
    });

    it("rejects invalid sourceId before invoking chunker or repository", async () => {
      const repository = createMockRepository();
      const chunker = vi.fn();

      await expect(
        chunkAndStoreSource(
          { sourceId: "not-a-uuid", content: "Valid content" },
          { repository, chunker },
        ),
      ).rejects.toThrow();

      expect(chunker).not.toHaveBeenCalled();
      expect(repository.replaceChunksForSource).not.toHaveBeenCalled();
    });

    it("rejects empty or whitespace-only content", async () => {
      const repository = createMockRepository();
      const chunker = vi.fn();

      await expect(
        chunkAndStoreSource(
          { sourceId: SOURCE_ID, content: "   \n\t  " },
          { repository, chunker },
        ),
      ).rejects.toThrow("Source content cannot be empty");

      expect(chunker).not.toHaveBeenCalled();
      expect(repository.replaceChunksForSource).not.toHaveBeenCalled();
    });

    it("rejects malformed chunker output before persisting", async () => {
      const repository = createMockRepository();
      const chunker = vi.fn(() => [
        {
          chunkIndex: 0,
          content: "Invalid offsets",
          heading: null,
          startOffset: 20,
          endOffset: 10,
        },
      ]);

      await expect(
        chunkAndStoreSource(
          { sourceId: SOURCE_ID, content: "Invalid offsets" },
          { repository, chunker },
        ),
      ).rejects.toThrow();

      expect(repository.replaceChunksForSource).not.toHaveBeenCalled();
    });

    it("supports idempotent re-chunking by delegating replacement to repository", async () => {
      const repository = createMockRepository();
      const secondRunChunks = [
        createStoredChunk({ chunkIndex: 0, content: "Updated chunk" }),
      ];
      repository.replaceChunksForSource.mockResolvedValue(secondRunChunks);

      const chunker = vi.fn(() => [
        {
          chunkIndex: 0,
          content: "Updated chunk",
          heading: "Overview",
          startOffset: 0,
          endOffset: 13,
        },
      ]);

      await chunkAndStoreSource(
        { sourceId: SOURCE_ID, content: "Updated chunk" },
        { repository, chunker },
      );
      const result = await chunkAndStoreSource(
        { sourceId: SOURCE_ID, content: "Updated chunk" },
        { repository, chunker },
      );

      expect(repository.replaceChunksForSource).toHaveBeenCalledTimes(2);
      expect(result.chunkCount).toBe(1);
      expect(result.chunks).toEqual(secondRunChunks);
    });
  });

  describe("getSourceChunks", () => {
    it("returns ordered chunks for the given source ID", async () => {
      const repository = createMockRepository();
      const chunks = [
        createStoredChunk({ chunkIndex: 0 }),
        createStoredChunk({
          id: "33333333-3333-4333-8333-333333333333",
          chunkIndex: 1,
          startOffset: 47,
          endOffset: 90,
        }),
      ];
      repository.getChunksBySourceId.mockResolvedValueOnce(chunks);

      const result = await getSourceChunks(SOURCE_ID, repository);

      expect(repository.getChunksBySourceId).toHaveBeenCalledWith(SOURCE_ID);
      expect(result).toEqual(chunks);
    });
  });
});
