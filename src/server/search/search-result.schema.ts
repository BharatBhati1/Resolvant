import z from "zod";

/**
 * Normalized search result returned by every search provider.
 *
 * Provider-specific response structures must be converted into this structure before entering the application.
 */
export const searchResultSchema = z.strictObject({
  title: z.string().trim().min(1).max(1000),

  url: z
    .url({
      protocol: /^https?$/,
    })
    .max(4096),

  description: z.string().max(5000).nullable(),

  domain: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .transform((value) => value.toLowerCase()),

  publishedAt: z.coerce.date().nullable(),

  provider: z.string().trim().min(1).max(100),
});

export const searchResultsSchema = z.array(searchResultSchema).max(100);

export type SearchResult = z.infer<typeof searchResultSchema>;
