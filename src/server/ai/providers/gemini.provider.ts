import { GoogleGenAI } from "@google/genai";
import { env } from "@/server/config/env";
import type {
  AIProvider,
  AIProviderResponse,
  GenerateObjectParams,
} from "../types/ai-provider";
import z from "zod";

export class GeminiProvider implements AIProvider {
  private readonly client: GoogleGenAI;
  private readonly model: string;

  constructor() {
    const apiKey = env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured.");
    }

    this.client = new GoogleGenAI({ apiKey });
    this.model = env.GEMINI_MODEL;
  }

  async generateObject<T>(
    params: GenerateObjectParams<T>,
  ): Promise<AIProviderResponse> {
    try {
      const response = await this.client.models.generateContent({
        model: this.model,

        contents: params.userPrompt,

        config: {
          systemInstruction: params.systemPrompt,
          responseMimeType: "application/json",
          responseJsonSchema: this.toJsonSchema(params),
        },
      });

      const text = response.text;

      if (!text) {
        throw new Error("Gemini returned an empty response.");
      }

      let output: unknown;

      try {
        output = JSON.parse(text);
      } catch {
        throw new Error("Gemini returned invalid JSON.");
      }

      return {
        output,
        model: this.model,
        usage: {
          inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
          outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
        },
      };
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message === "Gemini returned an empty response." ||
          error.message === "Gemini returned invalid JSON.")
      ) {
        throw error;
      }

      throw new Error("Gemini generation failed.", {
        cause: error,
      });
    }
  }

  private toJsonSchema<T>(params: GenerateObjectParams<T>) {
    return z.toJSONSchema(params.schema, {
      target: "draft-07",
    });
  }
}
