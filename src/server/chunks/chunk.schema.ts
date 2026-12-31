import { z } from "zod";

export const chunkInputSchema = z.object({
  sourceId: z.string().uuid(),
  content: z.string().trim().min(1, "Source content cannot be empty"),
});

export const chunkResultSchema = z
  .object({
    chunkIndex: z.number().int().min(0),
    content: z.string().min(1),
    heading: z.string().nullable(),
    startOffset: z.number().int().min(0),
    endOffset: z.number().int().positive(),
  })
  .refine((chunk) => chunk.endOffset > chunk.startOffset, {
    message: "endOffset must be greater than startOffset",
    path: ["endOffset"],
  });

export const chunkResultsSchema = z.array(chunkResultSchema);

export type ValidatedChunkInput = z.infer<typeof chunkInputSchema>;

export type ValidatedChunkResult = z.infer<typeof chunkResultSchema>;
