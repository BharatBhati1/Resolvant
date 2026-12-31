import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/ai/ai.service", () => ({
  AIService: vi.fn().mockImplementation(() => ({
    generateObject: vi.fn(),
  })),
}));

import type { AIService } from "@/server/ai/ai.service";
import { extractClaimsFromChunk } from "@/server/evidence/extraction/claim-extractor";

type GenerateObjectResult = Awaited<ReturnType<AIService["generateObject"]>>;

function createMockAIService(
  handler: () => Promise<GenerateObjectResult>,
): Pick<AIService, "generateObject"> {
  const generateObject = vi.fn(handler);

  return {
    generateObject: generateObject as unknown as AIService["generateObject"],
  };
}

const PROJECT_ID = "11111111-1111-4111-8111-111111111111";
const SOURCE_ID = "22222222-2222-4222-8222-222222222222";
const CHUNK_ID = "33333333-3333-4333-8333-333333333333";

describe("extractClaimsFromChunk", () => {
  it("extracts and attaches deterministic source and chunk IDs via AIService", async () => {
    const aiService = createMockAIService(async () => ({
      output: {
        claims: [
          {
            subQuestion: "Does it support self-hosting?",
            text: "Self-hosted deployment is supported via Docker.",
            evidenceExcerpt: "Deploy on your own infrastructure with Docker.",
            relationship: "SUPPORTING" as const,
          },
        ],
      },
      model: "mock-model",
      usage: { inputTokens: 120, outputTokens: 45 },
    }));

    const result = await extractClaimsFromChunk(
      {
        researchProjectId: PROJECT_ID,
        researchQuestion: "Compare workflow automation tools",
        subQuestions: ["Does it support self-hosting?"],
        sourceId: SOURCE_ID,
        chunkId: CHUNK_ID,
        chunkHeading: "Deployment",
        chunkContent: "Deploy on your own infrastructure with Docker.",
      },
      { aiService },
    );

    expect(aiService.generateObject).toHaveBeenCalledTimes(1);
    expect(result.model).toBe("mock-model");
    expect(result.claims).toEqual([
      {
        researchProjectId: PROJECT_ID,
        sourceId: SOURCE_ID,
        chunkId: CHUNK_ID,
        subQuestion: "Does it support self-hosting?",
        text: "Self-hosted deployment is supported via Docker.",
        evidenceExcerpt: "Deploy on your own infrastructure with Docker.",
        relationship: "SUPPORTING",
      },
    ]);
  });

  it("rejects invalid AI output that fails Zod validation", async () => {
    const aiService = createMockAIService(async () => ({
      output: {
        claims: [
          {
            subQuestion: "Pricing",
            text: "Free tier exists",
            evidenceExcerpt: "Free",
            relationship: "INVALID_RELATIONSHIP",
          },
        ],
      },
      model: "mock-model",
      usage: { inputTokens: 0, outputTokens: 0 },
    }));

    await expect(
      extractClaimsFromChunk(
        {
          researchProjectId: PROJECT_ID,
          researchQuestion: "Compare workflow automation tools",
          subQuestions: ["Pricing"],
          sourceId: SOURCE_ID,
          chunkId: CHUNK_ID,
          chunkHeading: null,
          chunkContent: "Pricing tiers vary.",
        },
        { aiService },
      ),
    ).rejects.toThrow();
  });

  it("rejects invalid input IDs before calling AIService", async () => {
    const generateObject = vi.fn();

    await expect(
      extractClaimsFromChunk(
        {
          researchProjectId: "bad-id",
          researchQuestion: "Q",
          subQuestions: ["S1"],
          sourceId: SOURCE_ID,
          chunkId: CHUNK_ID,
          chunkHeading: null,
          chunkContent: "Content",
        },
        {
          aiService: {
            generateObject:
              generateObject as unknown as AIService["generateObject"],
          },
        },
      ),
    ).rejects.toThrow();

    expect(generateObject).not.toHaveBeenCalled();
  });
});
