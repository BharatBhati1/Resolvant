import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  processDiscoveredSources,
  retrySourceExtraction,
} from "@/server/sources/source.service";

import type { FetchedSource } from "@/server/sources/source-fetcher";

import type { ExtractedContent } from "@/server/sources/content-extractor";

import { EXTRACTION_VERSION } from "@/server/sources/content-extractor";

import { sourceRepository } from "@/server/sources/source.repository";

vi.mock("@/server/sources/source.repository", () => ({
  sourceRepository: {
    getSourceById: vi.fn(),
    getDiscoveredSources: vi.fn(),
    markSourceFetching: vi.fn(),
    markSourceExtracted: vi.fn(),
    markSourceFailed: vi.fn(),
  },
}));

const mockRepository = vi.mocked(sourceRepository);

const RESEARCH_PROJECT_ID = randomUUID();

const createSource = (overrides = {}) => ({
  id: "source-123",
  researchProjectId: RESEARCH_PROJECT_ID,
  url: "https://example.com/article",
  canonicalUrl: "https://example.com/article",
  title: "Example Article",
  domain: "example.com",
  snippet: "Example snippet",
  publishedAt: null,
  extractedContent: null,
  contentHash: null,
  fetchedAt: null,
  extractionVersion: null,
  errorMessage: null,
  status: "discovered" as const,
  createdAt: new Date(),
  ...overrides,
});

const createFetchedSource = (
  overrides: Partial<FetchedSource> = {},
): FetchedSource => ({
  url: "https://example.com/article",
  html: "<html><body>Example article content</body></html>",
  statusCode: 200,
  contentType: "text/html",
  ...overrides,
});

const createExtractedContent = (
  overrides: Partial<ExtractedContent> = {},
): ExtractedContent => ({
  title: "Extracted Article",
  content: "This is extracted research content.",
  headings: ["Introduction"],
  paragraphs: ["This is extracted research content."],
  lists: [],
  canonicalUrl: "https://example.com/article",
  author: "Example Author",
  publishedAt: null,
  description: "Example description",
  ...overrides,
});

describe("processDiscoveredSources", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockRepository.getDiscoveredSources.mockResolvedValue([
      createSource(),
    ] as Awaited<ReturnType<typeof sourceRepository.getDiscoveredSources>>);

    mockRepository.markSourceFetching.mockResolvedValue(
      createSource({
        status: "fetching",
      }) as Awaited<ReturnType<typeof sourceRepository.markSourceFetching>>,
    );

    mockRepository.markSourceExtracted.mockImplementation(
      async (sourceId, data) =>
        createSource({
          id: sourceId,
          title: data.title,
          extractedContent: data.extractedContent,
          contentHash: data.contentHash,
          fetchedAt: data.fetchedAt,
          extractionVersion: data.extractionVersion,
          status: "extracted",
        }) as Awaited<ReturnType<typeof sourceRepository.markSourceExtracted>>,
    );

    mockRepository.markSourceFailed.mockResolvedValue(
      createSource({
        status: "failed",
      }) as Awaited<ReturnType<typeof sourceRepository.markSourceFailed>>,
    );
  });

  it("processes discovered sources successfully", async () => {
    const fetcher = vi.fn().mockResolvedValue(createFetchedSource());

    const extractor = vi.fn().mockReturnValue(createExtractedContent());

    const result = await processDiscoveredSources(RESEARCH_PROJECT_ID, {
      fetcher,
      extractor,
    });

    expect(result.researchProjectId).toBe(RESEARCH_PROJECT_ID);
    expect(result.totalSources).toBe(1);
    expect(result.extractedSources).toBe(1);
    expect(result.failedSources).toBe(0);

    expect(fetcher).toHaveBeenCalledWith("https://example.com/article");

    expect(extractor).toHaveBeenCalledWith(
      expect.any(String),
      "https://example.com/article",
    );
  });

  it("claims the source before fetching", async () => {
    const fetcher = vi.fn().mockResolvedValue(createFetchedSource());

    await processDiscoveredSources(RESEARCH_PROJECT_ID, {
      fetcher,
      extractor: vi.fn().mockReturnValue(createExtractedContent()),
    });

    expect(mockRepository.markSourceFetching).toHaveBeenCalledWith(
      "source-123",
    );

    expect(
      mockRepository.markSourceFetching.mock.invocationCallOrder[0],
    ).toBeLessThan(fetcher.mock.invocationCallOrder[0] ?? Infinity);
  });

  it("saves extracted content and SHA-256 hash", async () => {
    const content = "This is extracted research content.";

    const result = await processDiscoveredSources(RESEARCH_PROJECT_ID, {
      fetcher: vi.fn().mockResolvedValue(createFetchedSource()),
      extractor: vi.fn().mockReturnValue(
        createExtractedContent({
          content,
        }),
      ),
    });

    const expectedHash = await import("node:crypto").then(({ createHash }) =>
      createHash("sha256").update(content, "utf8").digest("hex"),
    );

    expect(mockRepository.markSourceExtracted).toHaveBeenCalledWith(
      "source-123",
      expect.objectContaining({
        title: "Extracted Article",
        extractedContent: content,
        contentHash: expectedHash,
        extractionVersion: EXTRACTION_VERSION,
        fetchedAt: expect.any(Date),
      }),
    );

    expect(result.results[0]?.contentHash).toBe(expectedHash);
  });

  it("returns zero counts when no sources are discovered", async () => {
    mockRepository.getDiscoveredSources.mockResolvedValue([]);

    const fetcher = vi.fn();

    const result = await processDiscoveredSources(RESEARCH_PROJECT_ID, {
      fetcher,
    });

    expect(result.totalSources).toBe(0);
    expect(result.extractedSources).toBe(0);
    expect(result.failedSources).toBe(0);
    expect(result.results).toEqual([]);

    expect(fetcher).not.toHaveBeenCalled();
  });

  it("marks sources as failed when fetching fails", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("Network unavailable"));

    const result = await processDiscoveredSources(RESEARCH_PROJECT_ID, {
      fetcher,
    });

    expect(result.failedSources).toBe(1);
    expect(result.extractedSources).toBe(0);

    expect(mockRepository.markSourceFailed).toHaveBeenCalledWith(
      "source-123",
      "Network unavailable",
    );

    expect(result.results[0]).toMatchObject({
      sourceId: "source-123",
      status: "failed",
      errorMessage: "Network unavailable",
    });
  });

  it("marks sources as failed when extraction fails", async () => {
    const result = await processDiscoveredSources(RESEARCH_PROJECT_ID, {
      fetcher: vi.fn().mockResolvedValue(createFetchedSource()),
      extractor: vi.fn().mockImplementation(() => {
        throw new Error("Extraction failed");
      }),
    });

    expect(result.failedSources).toBe(1);

    expect(mockRepository.markSourceFailed).toHaveBeenCalledWith(
      "source-123",
      "Extraction failed",
    );
  });

  it("does not process sources already claimed by another worker", async () => {
    mockRepository.markSourceFetching.mockImplementation(async () => null);

    const fetcher = vi.fn();

    const result = await processDiscoveredSources(RESEARCH_PROJECT_ID, {
      fetcher,
    });

    expect(result.totalSources).toBe(1);
    expect(result.extractedSources).toBe(0);
    expect(result.failedSources).toBe(0);
    expect(result.results).toEqual([]);

    expect(fetcher).not.toHaveBeenCalled();
  });

  it("marks the source as failed if extracted content cannot be saved", async () => {
    mockRepository.markSourceExtracted.mockImplementation(async () => null);

    const result = await processDiscoveredSources(RESEARCH_PROJECT_ID, {
      fetcher: vi.fn().mockResolvedValue(createFetchedSource()),
      extractor: vi.fn().mockReturnValue(createExtractedContent()),
    });

    expect(result.failedSources).toBe(1);

    expect(mockRepository.markSourceFailed).toHaveBeenCalledWith(
      "source-123",
      "Source status changed before extraction could be saved.",
    );
  });

  it("validates concurrency", async () => {
    await expect(
      processDiscoveredSources(RESEARCH_PROJECT_ID, {
        concurrency: 10,
      }),
    ).rejects.toThrow();

    expect(mockRepository.getDiscoveredSources).not.toHaveBeenCalled();
  });

  it("handles multiple sources", async () => {
    mockRepository.getDiscoveredSources.mockResolvedValue([
      createSource({ id: "source-1" }),
      createSource({ id: "source-2" }),
      createSource({ id: "source-3" }),
    ] as Awaited<ReturnType<typeof sourceRepository.getDiscoveredSources>>);

    mockRepository.markSourceFetching.mockImplementation(
      async (id) =>
        createSource({
          id,
          status: "fetching",
        }) as Awaited<ReturnType<typeof sourceRepository.markSourceFetching>>,
    );

    const result = await processDiscoveredSources(RESEARCH_PROJECT_ID, {
      concurrency: 2,
      fetcher: vi.fn().mockResolvedValue(createFetchedSource()),
      extractor: vi.fn().mockReturnValue(createExtractedContent()),
    });

    expect(result.totalSources).toBe(3);
    expect(result.extractedSources).toBe(3);
    expect(result.failedSources).toBe(0);
  });

  it("continues processing when one source fails", async () => {
    mockRepository.getDiscoveredSources.mockResolvedValue([
      createSource({ id: "source-1" }),
      createSource({ id: "source-2" }),
    ] as Awaited<ReturnType<typeof sourceRepository.getDiscoveredSources>>);

    mockRepository.markSourceFetching.mockImplementation(
      async (id) =>
        createSource({
          id,
          status: "fetching",
        }) as Awaited<ReturnType<typeof sourceRepository.markSourceFetching>>,
    );

    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network unavailable"))
      .mockResolvedValueOnce(createFetchedSource());

    const result = await processDiscoveredSources(RESEARCH_PROJECT_ID, {
      concurrency: 1,
      fetcher,
      extractor: vi.fn().mockReturnValue(createExtractedContent()),
    });

    expect(result.totalSources).toBe(2);
    expect(result.failedSources).toBe(1);
    expect(result.extractedSources).toBe(1);
  });

  it("isolates source claim failures", async () => {
    mockRepository.getDiscoveredSources.mockResolvedValue([
      createSource(),
    ] as Awaited<ReturnType<typeof sourceRepository.getDiscoveredSources>>);

    mockRepository.markSourceFetching.mockRejectedValue(
      new Error("Database unavailable"),
    );

    const result = await processDiscoveredSources(RESEARCH_PROJECT_ID);

    expect(result.failedSources).toBe(1);

    expect(result.results[0]).toMatchObject({
      sourceId: "source-123",
      status: "failed",
      errorMessage: "Database unavailable",
    });
  });
});

describe("retrySourceExtraction", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockRepository.getSourceById.mockResolvedValue(
      createSource({
        status: "failed",
      }) as Awaited<ReturnType<typeof sourceRepository.getSourceById>>,
    );

    mockRepository.markSourceFetching.mockResolvedValue(
      createSource({
        status: "fetching",
      }) as Awaited<ReturnType<typeof sourceRepository.markSourceFetching>>,
    );

    mockRepository.markSourceExtracted.mockImplementation(
      async (sourceId, data) =>
        createSource({
          id: sourceId,
          title: data.title,
          status: "extracted",
        }) as Awaited<ReturnType<typeof sourceRepository.markSourceExtracted>>,
    );
  });

  it("retries a failed source successfully", async () => {
    const result = await retrySourceExtraction("source-123", {
      fetcher: vi.fn().mockResolvedValue(createFetchedSource()),
      extractor: vi.fn().mockReturnValue(createExtractedContent()),
    });

    expect(mockRepository.getSourceById).toHaveBeenCalledWith("source-123");

    expect(result).toMatchObject({
      sourceId: "source-123",
      status: "extracted",
      title: "Extracted Article",
    });
  });

  it("throws when the source does not exist", async () => {
    mockRepository.getSourceById.mockResolvedValue(null);

    await expect(retrySourceExtraction("missing-source")).rejects.toThrow(
      "Research source was not found.",
    );
  });

  it("rejects retrying a source that is not failed", async () => {
    mockRepository.getSourceById.mockResolvedValue(
      createSource({
        status: "extracted",
      }) as Awaited<ReturnType<typeof sourceRepository.getSourceById>>,
    );

    await expect(retrySourceExtraction("source-123")).rejects.toThrow(
      "Only failed sources can be retried.",
    );
  });

  it("rejects retry when another worker claims the source", async () => {
    mockRepository.markSourceFetching.mockImplementation(async () => null);

    await expect(retrySourceExtraction("source-123")).rejects.toThrow(
      "Source is already being processed or its status changed.",
    );
  });

  it("marks the retried source as failed when fetching fails", async () => {
    const result = await retrySourceExtraction("source-123", {
      fetcher: vi.fn().mockRejectedValue(new Error("Retry failed")),
    });

    expect(result).toMatchObject({
      sourceId: "source-123",
      status: "failed",
      errorMessage: "Retry failed",
    });

    expect(mockRepository.markSourceFailed).toHaveBeenCalledWith(
      "source-123",
      "Retry failed",
    );
  });
});
