import type { LLMRequest, LLMResponse } from "./types";

export interface LLMProvider {
  readonly name: string;

  generate(request: LLMRequest): Promise<LLMResponse>;
}
