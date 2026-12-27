export interface SearchResult {
  title: string;
  url: string;
  snippet: string | null;
  domain: string;
  publishedAt: Date | null;
}

export interface SearchParams {
  query: string;
  limit: number;
}

export interface SaveDiscoveredSourceInput extends SearchResult {
  canonicalUrl: string;
}
