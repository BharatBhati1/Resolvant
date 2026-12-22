import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  AIOutputValidationError,
  validateAIOutput,
} from "@/server/ai/schemas/ai-output.schema";

const researchPlanSchema = z.object({
  objective: z.string().min(1),

  topics: z.array(z.string()).min(1),

  subQuestions: z.array(z.string()),

  searchQueries: z.array(z.string()).min(1),
});

describe("validateAIOutput", () => {
  it("returns valid structured output", () => {
    const output = {
      objective: "Compare automation platforms",

      topics: ["Architecture", "Pricing"],

      subQuestions: ["How do their architectures differ?"],

      searchQueries: ["Open-source automation platforms"],
    };

    const result = validateAIOutput(researchPlanSchema, output);

    expect(result).toEqual(output);
  });

  it("rejects invalid structured output", () => {
    const output = {
      objective: 123,

      topics: "Architecture",

      subQuestions: [],

      searchQueries: null,
    };

    expect(() => validateAIOutput(researchPlanSchema, output)).toThrow(
      AIOutputValidationError,
    );
  });

  it("rejects missing required properties", () => {
    const output = {
      objective: "Compare automation platforms",
    };

    expect(() => validateAIOutput(researchPlanSchema, output)).toThrow(
      AIOutputValidationError,
    );
  });

  it("rejects empty required arrays", () => {
    const output = {
      objective: "Compare automation platforms",

      topics: [],

      subQuestions: [],

      searchQueries: [],
    };

    expect(() => validateAIOutput(researchPlanSchema, output)).toThrow(
      AIOutputValidationError,
    );
  });

  it("preserves Zod validation issues", () => {
    const output = {
      objective: 123,
      topics: [],
      subQuestions: [],
      searchQueries: [],
    };

    try {
      validateAIOutput(researchPlanSchema, output);

      expect.fail("Expected validation to fail.");
    } catch (error) {
      expect(error).toBeInstanceOf(AIOutputValidationError);

      if (error instanceof AIOutputValidationError) {
        expect(error.issues.length).toBeGreaterThan(0);
      }
    }
  });
});
