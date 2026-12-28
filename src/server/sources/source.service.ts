import "server-only";

import { createHash } from "node:crypto";

import { processSourcesSchema } from "./source.schema";

import { EXTRACTION_VERSION, extractContent } from "./content-extractor";

import { fetchSource } from "./source-fetcher";

import { sourceRepository } from "./source.repository";

import type { ProcessSourceResult, ProcessSourcesResult } from "./source.types";

type SourceRepository = Pick<
  typeof sourceRepository,
  | "getSourceById"
  | "getDiscoveredSources"
  | "markSourceFetching"
  | "markSourceExtracted"
  | "markSourceFailed"
>;

export interface SourceServiceOptions {
  concurrency?: number;

  repository?: SourceRepository;

  fetcher?: typeof fetchSource;

  extractor?: typeof extractContent;
}

const DEFAULT_CONCURRENCY = 3;

/**
 * Calculate a SHA-256 hash of extracted content.
 *
 * This allows Phase 7 and future executions
 * to detect whether webpage content changed.
 */
function calculateContentHash(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

/**
 * Convert unknown errors into safe database messages.
 */
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message.slice(0, 2000);
  }

  return "An unknown error occurred while processing the source.";
}

/**
 * Process one discovered source.
 *
 * 1. Claim source for processing.
 * 2. Fetch webpage.
 * 3. Extract content.
 * 4. Calculate content hash.
 * 5. Save extracted content.
 * 6. Record failures independently.
 */
async function processSingleSource(
  sourceId: string,
  dependencies: {
    repository: SourceRepository;
    fetcher: typeof fetchSource;
    extractor: typeof extractContent;
  },
): Promise<ProcessSourceResult | null> {
  const { repository, fetcher, extractor } = dependencies;

  // Atomically claim the source.
  const source = await repository.markSourceFetching(sourceId);

  // Another execution may already own this source.
  if (!source) {
    return null;
  }

  try {
    // Fetch the actual webpage.
    const fetched = await fetcher(source.url);

    // Extract useful research content.
    const extracted = extractor(fetched.html, fetched.url);

    // Calculate a stable content fingerprint.
    const contentHash = calculateContentHash(extracted.content);

    // Persist extracted content.
    const updated = await repository.markSourceExtracted(source.id, {
      title: extracted.title,
      extractedContent: extracted.content,
      contentHash,
      fetchedAt: new Date(),
      extractionVersion: EXTRACTION_VERSION,
    });

    if (!updated) {
      throw new Error(
        "Source status changed before extraction could be saved.",
      );
    }

    return {
      sourceId: source.id,
      status: "extracted",
      title: extracted.title,
      contentHash,
    };
  } catch (error) {
    const errorMessage = getErrorMessage(error);

    // Save the failure without stopping other sources.
    await repository.markSourceFailed(source.id, errorMessage);

    return {
      sourceId: source.id,
      status: "failed",
      errorMessage,
    };
  }
}

/**
 * Process multiple sources with bounded concurrency.
 *
 * Each source is processed independently.
 * One source failure does not stop other sources.
 */
async function processSourceBatch(
  sourceIds: string[],
  concurrency: number,
  dependencies: {
    repository: SourceRepository;
    fetcher: typeof fetchSource;
    extractor: typeof extractContent;
  },
): Promise<ProcessSourceResult[]> {
  const results: ProcessSourceResult[] = [];

  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (true) {
      const index = nextIndex++;

      if (index >= sourceIds.length) {
        return;
      }

      const sourceId = sourceIds[index];

      if (!sourceId) {
        continue;
      }

      try {
        const result = await processSingleSource(sourceId, dependencies);

        if (result) {
          results.push(result);
        }
      } catch (error) {
        // Database/claim failures are isolated too.
        results.push({
          sourceId,
          status: "failed",
          errorMessage: getErrorMessage(error),
        });
      }
    }
  }

  const workerCount = Math.min(concurrency, sourceIds.length);

  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return results;
}

/**
 * Discover sources waiting for extraction and process them.
 *
 * This function is called after search discovery
 * has persisted the search results.
 */
export async function processDiscoveredSources(
  researchProjectId: string,
  options: SourceServiceOptions = {},
): Promise<ProcessSourcesResult> {
  const input = processSourcesSchema.parse({
    researchProjectId,
    concurrency: options.concurrency ?? DEFAULT_CONCURRENCY,
  });

  const repository = options.repository ?? sourceRepository;

  const fetcher = options.fetcher ?? fetchSource;

  const extractor = options.extractor ?? extractContent;

  // Retrieve all newly discovered sources.
  const sources = await repository.getDiscoveredSources(
    input.researchProjectId,
  );

  if (sources.length === 0) {
    return {
      researchProjectId: input.researchProjectId,
      totalSources: 0,
      extractedSources: 0,
      failedSources: 0,
      results: [],
    };
  }

  // Process sources independently.
  const results = await processSourceBatch(
    sources.map((source) => source.id),
    input.concurrency,
    {
      repository,
      fetcher,
      extractor,
    },
  );

  return {
    researchProjectId: input.researchProjectId,
    totalSources: sources.length,
    extractedSources: results.filter((result) => result.status === "extracted")
      .length,
    failedSources: results.filter((result) => result.status === "failed")
      .length,
    results,
  };
}

/**
 * Retry extraction for one failed source.
 *
 * Does not execute the entire research plan again.
 */
export async function retrySourceExtraction(
  sourceId: string,
  options: SourceServiceOptions = {},
): Promise<ProcessSourceResult> {
  const repository = options.repository ?? sourceRepository;

  const source = await repository.getSourceById(sourceId);

  if (!source) {
    throw new Error("Research source was not found.");
  }

  if (source.status !== "failed") {
    throw new Error("Only failed sources can be retried.");
  }

  const result = await processSingleSource(source.id, {
    repository,
    fetcher: options.fetcher ?? fetchSource,
    extractor: options.extractor ?? extractContent,
  });

  if (!result) {
    throw new Error("Source is already being processed or its status changed.");
  }

  return result;
}
