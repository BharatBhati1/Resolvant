import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AppError } from "@/server/errors/app-error";
import { executePrompt } from "@/server/ai/services/prompt.service";
import type { AIPrompt } from "@/server/ai/prompts/prompt.types";

vi.mock("@/server/ai/services/ai.service", () => ({
  generateObject: vi.fn().mockResolvedValue({
    data: {
      result: "Successful result",
    },
    model: "mock-model",
    provider: "mock",
    durationMs: 10,
  }),
}));

import { generateObject } from "@/server/ai/services/ai.service";

const testPrompt: AIPrompt<{ question: string }, { result: string }> = {
  id: "test-prompt",
  version: "1.0.0",
  description: "Test prompt",
  systemPrompt: "You are a helpful assistant.",
  inputSchema: z.object({
    question: z.string().min(5),
  }),
  outputSchema: z.object({
    result: z.string(),
  }),
  buildUserPrompt: (input) => input.question,
};

describe("Prompt Service", () => {
  it("executes a valid prompt", async () => {
    const result = await executePrompt(testPrompt, {
      question: "Explain research.",
    });

    expect(result.data.result).toBe("Successful result");
    expect(generateObject).toHaveBeenCalledOnce();
  });

  it("rejects invalid prompt input", async () => {
    await expect(
      executePrompt(testPrompt, {
        question: "No",
      }),
    ).rejects.toBeInstanceOf(AppError);

    expect(generateObject).not.toHaveBeenCalled();
  });

  it("uses the prompt's system instruction", async () => {
    await executePrompt(testPrompt, {
      question: "Explain research.",
    });

    expect(generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        systemPrompt: testPrompt.systemPrompt,
      }),
    );
  });

  it("uses the generated user prompt", async () => {
    await executePrompt(testPrompt, {
      question: "Explain research.",
    });

    expect(generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        userPrompt: "Explain research.",
      }),
    );
  });

  it("uses the prompt output schema", async () => {
    await executePrompt(testPrompt, {
      question: "Explain research.",
    });

    expect(generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        schema: testPrompt.outputSchema,
      }),
    );
  });
});
