import z from "zod";

export class AIOutputValidationError extends Error {
  public readonly issues: z.ZodIssue[];

  constructor(issues: z.ZodIssue[]) {
    super("AI provider returned an invalid structured response.");

    this.name = "AIOutputValidationError";
    this.issues = issues;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function validateAIOutput<T>(schema: z.ZodType<T>, output: unknown): T {
  const result = schema.safeParse(output);

  if (!result.success) {
    throw new AIOutputValidationError(result.error.issues);
  }

  return result.data;
}
