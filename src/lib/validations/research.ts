import { researchStatuses } from "@/db/schema";
import z from "zod";

// src/lib/types/research.ts

export type ResearchStatus =
  | "draft"
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export interface Research {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  originalQuery: string;
  status: ResearchStatus;
  createdAt: Date;
  updatedAt: Date;
}

export const createResearchSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(150, "Title cannot exceed 150 characters."),

  description: z
    .string()
    .trim()
    .max(1000, "Description cannot exceed 1000 characters.")
    .optional()
    .nullable(),

  originalQuery: z
    .string()
    .trim()
    .min(10, "Research question must be at least 10 characters.")
    .max(5000, "Research question cannot exceed 5000 characters."),
});

// get research by Id
export const researchIdSchema = z.object({
  researchId: z.string().uuid("Invalid research ID."),
});

// Research Update Schema

export const updateResearchSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),

    description: z.string().trim().max(2000).nullable().optional(),

    originalQuery: z.string().trim().min(10).max(5000).optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.originalQuery !== undefined,
    {
      message: "At least one field must be provided.",
    },
  );

// Research Status update

export const updateResearchStatusSchema = z.object({
  status: z.enum(researchStatuses),
});

export type CreateResearchInput = z.infer<typeof createResearchSchema>;

export type ResearchIdInput = z.infer<typeof researchIdSchema>;

export type UpdateResearchInput = z.infer<typeof updateResearchSchema>;

export type UpdateResearchStatusInput = z.infer<
  typeof updateResearchStatusSchema
>;
