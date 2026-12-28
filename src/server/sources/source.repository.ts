import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { researchSources } from "@/db/schema/research-sources";

import type { SaveDiscoveredSourceInput } from "@/server/search/search.types";

import type { UpdateExtractedSourceInput } from "./source.types";

type ResearchSource = typeof researchSources.$inferSelect;

/**
 * Save newly discovered sources.
 *
 * Duplicate URLs are ignored using the unique
 * project + canonical URL constraint.
 */
async function saveDiscoveredSources(
  researchProjectId: string,
  results: SaveDiscoveredSourceInput[],
) {
  if (results.length === 0) {
    return [];
  }

  return db
    .insert(researchSources)
    .values(
      results.map((result) => ({
        researchProjectId,
        url: result.url,
        canonicalUrl: result.canonicalUrl,
        title: result.title,
        domain: result.domain,
        snippet: result.snippet,
        publishedAt: result.publishedAt,
        status: "discovered" as const,
      })),
    )
    .onConflictDoNothing({
      target: [researchSources.researchProjectId, researchSources.canonicalUrl],
    })
    .returning();
}

/**
 * Retrieve one source.
 */
async function getSourceById(sourceId: string): Promise<ResearchSource | null> {
  const [source] = await db
    .select()
    .from(researchSources)
    .where(eq(researchSources.id, sourceId))
    .limit(1);

  return source ?? null;
}

/**
 * Retrieve sources belonging to a research project.
 */
async function getSourcesByProject(researchProjectId: string) {
  return db
    .select()
    .from(researchSources)
    .where(eq(researchSources.researchProjectId, researchProjectId))
    .orderBy(asc(researchSources.createdAt));
}

/**
 * Retrieve sources waiting for extraction.
 */
async function getDiscoveredSources(researchProjectId: string) {
  return db
    .select()
    .from(researchSources)
    .where(
      and(
        eq(researchSources.researchProjectId, researchProjectId),
        eq(researchSources.status, "discovered"),
      ),
    )
    .orderBy(asc(researchSources.createdAt));
}

/**
 * Mark a source as fetching.
 *
 * Only discovered or failed sources can transition
 * into fetching.
 *
 * Returning null means another operation already
 * changed its status.
 */
async function markSourceFetching(
  sourceId: string,
): Promise<ResearchSource | null> {
  const [source] = await db
    .update(researchSources)
    .set({
      status: "fetching",
      errorMessage: null,
    })
    .where(
      and(
        eq(researchSources.id, sourceId),
        inArray(researchSources.status, ["discovered", "failed"]),
      ),
    )
    .returning();

  return source ?? null;
}

/**
 * Save extracted content and update source status.
 */
async function markSourceExtracted(
  sourceId: string,
  data: UpdateExtractedSourceInput,
): Promise<ResearchSource | null> {
  const [source] = await db
    .update(researchSources)
    .set({
      title: data.title,
      extractedContent: data.extractedContent,
      contentHash: data.contentHash,
      fetchedAt: data.fetchedAt,
      extractionVersion: data.extractionVersion,
      errorMessage: null,
      status: "extracted",
    })
    .where(
      and(
        eq(researchSources.id, sourceId),
        eq(researchSources.status, "fetching"),
      ),
    )
    .returning();

  return source ?? null;
}

/**
 * Record an extraction failure.
 */
async function markSourceFailed(
  sourceId: string,
  errorMessage: string,
): Promise<ResearchSource | null> {
  const [source] = await db
    .update(researchSources)
    .set({
      status: "failed",
      errorMessage: errorMessage.slice(0, 2000),
    })
    .where(
      and(
        eq(researchSources.id, sourceId),
        eq(researchSources.status, "fetching"),
      ),
    )
    .returning();

  return source ?? null;
}

export const sourceRepository = {
  saveDiscoveredSources,
  getSourceById,
  getSourcesByProject,
  getDiscoveredSources,
  markSourceFetching,
  markSourceExtracted,
  markSourceFailed,
};
