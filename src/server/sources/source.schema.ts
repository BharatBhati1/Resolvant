import z from "zod";

export const sourceIdSchema = z.object({
  sourceId: z.string().uuid(),
});

export const researchProjectIdSchema = z.object({
  researchProjectId: z.string().uuid(),
});

export const processSourcesSchema = z.object({
  researchProjectId: z.string().uuid(),
  concurrency: z.number().int().min(1).max(5).default(3),
});

export const retrySourceSchema = z.object({
  sourceId: z.string().uuid(),
});

export const sourceStatusSchema = z.enum([
  "discovered",
  "fetching",
  "extracted",
  "failed",
]);

export const sourceRecordSchema = z.object({
  id: z.string().uuid(),
  researchProjectId: z.string().uuid(),
  url: z.string().url(),
  canonicalUrl: z.string().url(),
  title: z.string().min(1),
  domain: z.string().min(1),
  snippet: z.string().nullable(),
  status: sourceStatusSchema,
});

export type ProcessSourcesInput = z.infer<typeof processSourcesSchema>;

export type RetrySourceInput = z.infer<typeof retrySourceSchema>;

export type SourceIdInput = z.infer<typeof sourceIdSchema>;

export type ResearchProjectIdInput = z.infer<typeof researchProjectIdSchema>;
