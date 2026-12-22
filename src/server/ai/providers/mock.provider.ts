import type {
  AIProvider,
  AIProviderResponse,
  GenerateObjectParams,
} from "../types/ai-provider";

export interface MockProviderOptions {
  model?: string;

  response?: unknown;

  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
}

export class MockProvider implements AIProvider {
  private readonly model: string;

  private readonly response?: unknown;

  private readonly usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };

  constructor(options: MockProviderOptions = {}) {
    this.model = options.model ?? "mock-model";
    this.response = options.response;
    this.usage = options.usage;
  }

  async generateObject<T>(
    params: GenerateObjectParams<T>,
  ): Promise<AIProviderResponse> {
    void params;

    return {
      output: this.response ?? {},
      model: this.model,
      usage: this.usage ?? {
        inputTokens: 0,
        outputTokens: 0,
      },
    };
  }
}
