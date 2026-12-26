import "server-only";

import { and, count, desc, eq } from "drizzle-orm";

import { db } from "@/db";

import { sources } from "@/db/schema/sources";

import type {
  CreateSourceInput,
  SourceListQuery,
  UpdateSourceInput,
} from "./source.schema";

export class SourceRepository {
  async create(input: CreateSourceInput) {
    const canonicalUrl = input.canonicalUrl ?? input.url;

    const [source] = await db
      .insert(sources)
      .values({
        researchProjectId: input.researchProjectId,
        url: input.url,
        canonicalUrl,
        title: input.title,
        domain: input.domain,
        description: input.description,
        publishedAt: input.publishedAt,
        provider: input.provider,
      })
      .onConflictDoNothing({
        target: [sources.researchProjectId, sources.canonicalUrl],
      })
      .returning();

    return source ?? null;
  }

  async findById(id: string) {
    const [source] = await db
      .select()
      .from(sources)
      .where(eq(sources.id, id))
      .limit(1);

    return source ?? null;
  }

  async findByIdAndResearchProject(id: string, researchProjectId: string) {
    const [source] = await db
      .select()
      .from(sources)
      .where(
        and(
          eq(sources.id, id),
          eq(sources.researchProjectId, researchProjectId),
        ),
      )
      .limit(1);

    return source ?? null;
  }

  async findByCanonicalUrl(researchProjectId: string, canonicalUrl: string) {
    const [source] = await db
      .select()
      .from(sources)
      .where(
        and(
          eq(sources.researchProjectId, researchProjectId),
          eq(sources.canonicalUrl, canonicalUrl),
        ),
      )
      .limit(1);

    return source ?? null;
  }

  async findMany(query: SourceListQuery) {
    const conditions = [eq(sources.researchProjectId, query.researchProjectId)];

    if (query.status) {
      conditions.push(eq(sources.status, query.status));
    }

    return db
      .select()
      .from(sources)
      .where(and(...conditions))
      .orderBy(desc(sources.createdAt))
      .limit(query.limit)
      .offset(query.offset);
  }

  async countByResearchProject(researchProjectId: string) {
    const [result] = await db
      .select({
        total: count(),
      })
      .from(sources)
      .where(eq(sources.researchProjectId, researchProjectId));

    return result?.total ?? 0;
  }

  async update(id: string, input: UpdateSourceInput) {
    const [source] = await db
      .update(sources)
      .set({
        ...input,
        updatedAt: new Date(),
      })
      .where(eq(sources.id, id))
      .returning();

    return source ?? null;
  }

  async delete(id: string) {
    const [source] = await db
      .delete(sources)
      .where(eq(sources.id, id))
      .returning({
        id: sources.id,
      });

    return source ?? null;
  }
}
