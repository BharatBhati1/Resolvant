import { db } from "@/db";
import { and, desc, eq, ilike, sql } from "drizzle-orm";
import {
  researchProjects,
  type ResearchStatus,
} from "@/db/schema/research-projects";
import type {
  CreateResearchInput,
  Research,
  UpdateResearchInput,
} from "@/lib/validations/research";
import { AppError } from "@/server/errors/app-error";
import { ERROR_CODES } from "@/lib/errors/error-codes";
import { canTransitionResearch } from "@/lib/research/research-lifecycle";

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

export async function getResearchById(
  researchId: string,
  userId: string,
): Promise<Research | null> {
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

export interface ListResearchOptions {
  page?: number;
  limit?: number;
  status?: ResearchStatus;
  search?: string;
  sortBy?: "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
}

export async function getUserResearch(
  userId: string,
  options: ListResearchOptions = {},
) {
  const {
    page = 1,
    limit = 10,
    status,
    search,
    sortBy = "updatedAt",
    sortOrder = "desc",
  } = options;

  const conditions = [eq(researchProjects.userId, userId)];

  if (status) {
    conditions.push(eq(researchProjects.status, status));
  }

  if (search) {
    conditions.push(ilike(researchProjects.title, `%${search}%`));
  }

  const whereCondition = and(...conditions);

  const orderBy =
    sortBy === "createdAt"
      ? sortOrder === "asc"
        ? researchProjects.createdAt
        : desc(researchProjects.createdAt)
      : sortOrder === "asc"
        ? researchProjects.updatedAt
        : desc(researchProjects.updatedAt);

  const [items, countResult] = await Promise.all([
    db
      .select()
      .from(researchProjects)
      .where(whereCondition)
      .orderBy(orderBy)
      .limit(limit)
      .offset((page - 1) * limit),

    db
      .select({ count: sql<number>`count(*)::int` })
      .from(researchProjects)
      .where(whereCondition),
  ]);

  const total = countResult[0]?.count ?? 0;

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
}

export async function updateResearch(
  researchId: string,
  userId: string,
  input: UpdateResearchInput,
) {
  const [research] = await db
    .update(researchProjects)
    .set(input)
    .where(
      and(
        eq(researchProjects.id, researchId),
        eq(researchProjects.userId, userId),
      ),
    )
    .returning();

  if (!research) {
    throw new AppError({
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
      message: "Research project not found.",
      statusCode: 404,
    });
  }

  return research;
}

export async function deleteResearch(researchId: string, userId: string) {
  const [deletedResearch] = await db
    .delete(researchProjects)
    .where(
      and(
        eq(researchProjects.id, researchId),
        eq(researchProjects.userId, userId),
      ),
    )
    .returning({
      id: researchProjects.id,
    });

  if (!deletedResearch) {
    throw new AppError({
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
      message: "Research project not found.",
      statusCode: 404,
    });
  }

  return deletedResearch;
}

export async function transitionResearchStatus(
  researchId: string,
  userId: string,
  nextStatus: ResearchStatus,
) {
  const research = await getResearchById(researchId, userId);

  if (!research) {
    throw new AppError({
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
      message: "Research project not found.",
      statusCode: 404,
    });
  }

  if (!canTransitionResearch(research.status, nextStatus)) {
    throw new AppError({
      code: ERROR_CODES.CONFLICT,
      message: `Cannot transition research from ${research.status} to ${nextStatus}.`,
      statusCode: 409,
    });
  }

  const [updatedResearch] = await db
    .update(researchProjects)
    .set({
      status: nextStatus,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(researchProjects.id, researchId),
        eq(researchProjects.userId, userId),
        eq(researchProjects.status, research.status),
      ),
    )
    .returning();

  if (!updatedResearch) {
    throw new AppError({
      code: ERROR_CODES.CONFLICT,
      message: "Research status changed concurrently. Please try again.",
      statusCode: 409,
    });
  }

  return updatedResearch;
}
