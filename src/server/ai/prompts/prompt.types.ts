import type { z } from "zod";

export interface PromptDefinition<
  TInputSchema extends z.ZodType = z.ZodType,
  TOutputSchema extends z.ZodType = z.ZodType,
> {
  id: string;
  version: string;
  description: string;

  systemPrompt: string;

  inputSchema: TInputSchema;
  outputSchema: TOutputSchema;

  buildUserPrompt(input: z.output<TInputSchema>): string;
}

export function definePrompt<
  TInputSchema extends z.ZodType,
  TOutputSchema extends z.ZodType,
>(
  definition: PromptDefinition<TInputSchema, TOutputSchema>,
): PromptDefinition<TInputSchema, TOutputSchema> {
  return definition;
}
