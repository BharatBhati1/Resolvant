import z from "zod";

import { researchStatuses } from "@/db/schema/research-projects";

export const researchListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(10),

  sort: z.enum(["createdAt", "updatedAt"]).default("updatedAt"),

  order: z.enum(["asc", "desc"]).default("desc"),

  status: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.enum(researchStatuses).optional(),
  ),

  search: z.string().trim().max(150).default(""),
});

export type ResearchListInput = z.infer<typeof researchListSchema>;
