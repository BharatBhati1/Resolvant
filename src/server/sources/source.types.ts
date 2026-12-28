import type { InferSelectModel } from "drizzle-orm";

import type { researchSources } from "@/db/schema/research-sources";

import type { ExtractedContent } from "./content-extractor";
import type { FetchedSource } from "./source-fetcher";

export type ResearchSource = InferSelectModel<typeof researchSources>;

export type SourceStatus = ResearchSource["status"];

export interface ProcessSourceResult {
  sourceId: string;
  status: "extracted" | "failed";
  title?: string;
  contentHash?: string;
  errorMessage?: string;
}

export interface ProcessSourcesResult {
  researchProjectId: string;
  totalSources: number;
  extractedSources: number;
  failedSources: number;
  results: ProcessSourceResult[];
}

export interface SourceProcessingOptions {
  concurrency?: number;
}

export interface SourceProcessingDependencies {
  fetcher: (url: string) => Promise<FetchedSource>;
  extractor: (html: string, originalUrl: string) => ExtractedContent;
}

export interface UpdateExtractedSourceInput {
  title: string;
  extractedContent: string;
  contentHash: string;
  fetchedAt: Date;
  extractionVersion: string;
}

export interface SourceFailureInput {
  errorMessage: string;
}
