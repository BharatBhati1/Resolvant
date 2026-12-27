import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { researchSources } from "@/db/schema/research-sources";

import type { SaveDiscoveredSourceInput } from "./search.types";

/**
 * Save newly discovered sources.
 *
 * Duplicate sources are ignored using the
 * (researchProjectId, canonicalUrl) unique constraint.
 */
async function saveDiscoveredSources(
  researchProjectId: string,
  results: SaveDiscoveredSourceInput[],
) {
  if (results.length === 0) {
    return [];
  }

  const inserted = await db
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

  return inserted;
}

/**
 * Retrieve all sources belonging to a research project.
 */
async function getResearchSources(researchProjectId: string) {
  return db
    .select()
    .from(researchSources)
    .where(eq(researchSources.researchProjectId, researchProjectId))
    .orderBy(researchSources.createdAt);
}

export const searchRepository = {
  saveDiscoveredSources,
  getResearchSources,
};
