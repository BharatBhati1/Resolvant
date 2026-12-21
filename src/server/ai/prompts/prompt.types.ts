import type z from "zod";

export interface AIPrompt<TInput, TOutput> {
  id: string;
  version: string;
  description: string;

  systemPrompt: string;

  buildUserPrompt: (input: TInput) => string;

  inputSchema: z.ZodType<TInput>;
  outputSchema: z.ZodType<TOutput>;
}
