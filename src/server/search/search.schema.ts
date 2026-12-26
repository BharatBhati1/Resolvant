import z from "zod";

export const searchParamsSchema = z.strictObject({
  query: z.string().trim().min(1).max(1000),
  limit: z.number().int().min(1).max(100),
});

export type ValidatedSearchParams = z.infer<typeof searchParamsSchema>;
