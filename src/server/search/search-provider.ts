import type { SearchParams, SearchResult } from "./search.types";

export interface SearchProvider {
  search(params: SearchParams): Promise<SearchResult[]>;
}
