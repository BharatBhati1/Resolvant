export type SourceStatus = "discovered" | "fetching" | "extracted" | "failed";

export interface ResearchSource {
  id: string;
  researchProjectId: string;
  url: string;
  canonicalUrl: string;
  title: string;
  domain: string;
  snippet: string | null;
  publishedAt: string | Date | null;
  extractedContent: string | null;
  contentHash: string | null;
  fetchedAt: string | Date | null;
  extractionVersion: string | null;
  errorMessage: string | null;
  status: SourceStatus;
  createdAt: string | Date;
}

export interface ResearchSourcesResponse {
  researchId: string;
  totalSources: number;
  extractedSources: number;
  failedSources: number;
  results: ResearchSource[];
}
