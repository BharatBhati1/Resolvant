import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { researchProjects } from "@/db/schema/research-projects";
import type { CreateResearchInput } from "@/lib/validations/research";
import { AppError } from "@/server/errors/app-error";
import { ERROR_CODES } from "@/lib/errors/error-codes";

export async function createResearch(
  userId: string,
  input: CreateResearchInput,
) {
  const [research] = await db
    .insert(researchProjects)
    .values({
      userId,
      title: input.title,
      description: input.description ?? null,
      originalQuery: input.originalQuery,
      status: "draft",
    })
    .returning();

  if (!research) {
    throw new AppError({
      code: ERROR_CODES.INTERNAL_SERVER_ERROR,
      message: "Failed to create research project.",
      statusCode: 500,
      isOperational: false,
    });
  }

  return research;
}

export async function getResearchById(researchId: string, userId: string) {
  const [research] = await db
    .select()
    .from(researchProjects)
    .where(
      and(
        eq(researchProjects.id, researchId),
        eq(researchProjects.userId, userId),
      ),
    )
    .limit(1);

  return research ?? null;
}
