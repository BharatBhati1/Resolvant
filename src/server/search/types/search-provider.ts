import type { SearchResult } from "../search-result.schema";

export interface SearchParams {
  query: string;
  limit: number;
}

export interface SearchProvider {
  readonly name: string;

  search(params: SearchParams): Promise<SearchResult[]>;
}
