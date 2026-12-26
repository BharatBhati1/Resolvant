import z from "zod";

export const SOURCE_STATUSES = [
  "DISCOVERED",
  "FETCHED",
  "EXTRACTED",
  "FAILED",
] as const;

export const sourceStatusSchema = z.enum(SOURCE_STATUSES);

export type SourceStatus = z.infer<typeof sourceStatusSchema>;

export const createSourceSchema = z.strictObject({
  researchProjectId: z.string().uuid(),

  url: z.string().url().max(4096),

  canonicalUrl: z.string().url().max(4096).optional(),

  title: z.string().trim().min(1).max(1000),

  domain: z.string().trim().min(1).max(255),

  description: z.string().max(5000).nullable().default(null),

  publishedAt: z.coerce.date().nullable().default(null),

  provider: z.string().trim().min(1).max(100),
});

export type CreateSourceInput = z.infer<typeof createSourceSchema>;

export const updateSourceSchema = z.strictObject({
  canonicalUrl: z.string().url().max(4096).optional(),

  title: z.string().trim().min(1).max(1000).optional(),

  description: z.string().max(5000).nullable().optional(),

  extractedContent: z.string().nullable().optional(),

  publishedAt: z.coerce.date().nullable().optional(),

  fetchedAt: z.coerce.date().nullable().optional(),

  contentHash: z.string().max(128).nullable().optional(),

  status: sourceStatusSchema.optional(),

  errorMessage: z.string().max(2000).nullable().optional(),
});

export type UpdateSourceInput = z.infer<typeof updateSourceSchema>;

export const sourceIdSchema = z.string().uuid();

export const sourceListQuerySchema = z.strictObject({
  researchProjectId: z.string().uuid(),

  status: sourceStatusSchema.optional(),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  offset: z.coerce.number().int().min(0).default(0),
});

export type SourceListQuery = z.infer<typeof sourceListQuerySchema>;
