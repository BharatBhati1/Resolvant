import { headers } from "next/headers";

import { auth } from "@/lib/auth/auth";
import { ERROR_CODES } from "@/lib/errors/error-codes";
import { researchIdSchema } from "@/lib/validations/research";

import { AppError } from "@/server/errors/app-error";
import { claimRepository } from "@/server/evidence/repositories/claim.repository";
import { evidenceRepository } from "@/server/evidence/repositories/evidence.repository";
import { errorResponse, successResponse } from "@/server/http";
import {
  renderReportMarkdown,
  type ReportEvidenceFootnote,
} from "@/server/reports/export/report-markdown";
import { reportRepository } from "@/server/reports/repositories/report.repository";
import { buildValidatedReportDraft } from "@/server/reports/services/report.service";
import { getResearchById } from "@/server/services/research.service";
import { sourceRepository } from "@/server/sources/source.repository";

interface RouteContext {
  params: Promise<{
    researchId: string;
  }>;
}

async function authenticateAndAuthorize(
  researchId: string,
  actionLabel: string,
) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: `You must be signed in to ${actionLabel}.`,
      statusCode: 401,
    });
  }

  const validation = researchIdSchema.safeParse({ researchId });

  if (!validation.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: "Invalid research ID.",
      statusCode: 400,
    });
  }

  const research = await getResearchById(researchId, session.user.id);

  if (!research) {
    throw new AppError({
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
      message: "Research project not found.",
      statusCode: 404,
    });
  }

  return { session, research };
}

function sanitizeFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return slug || "research-report";
}

/**
 * POST /api/research/[researchId]/report
 * Generates, citation-validates, and persists a new versioned report.
 */
export async function POST(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const { researchId } = await context.params;
    const { research } = await authenticateAndAuthorize(
      researchId,
      "generate a research report",
    );

    const claims = await claimRepository.getClaimsByProjectId(researchId);
    const evidenceRows = await evidenceRepository.getEvidenceByClaimIds(
      claims.map((claim) => claim.id),
    );

    const { draft, citationIds } = await buildValidatedReportDraft({
      researchProjectId: researchId,
      researchQuestion: research.originalQuery,
      projectEvidenceIds: evidenceRows.map((row) => row.id),
    });

    const report = await reportRepository.createReportWithCitations({
      researchProjectId: researchId,
      title: draft.title,
      executiveSummary: draft.executiveSummary,
      sections: draft.sections,
      openConflicts: draft.openConflicts,
      citations: citationIds,
    });

    return successResponse(report, 201);
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * GET /api/research/[researchId]/report
 * Returns the latest persisted report (JSON) or downloads it as Markdown (?format=markdown).
 */
export async function GET(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const { researchId } = await context.params;
    await authenticateAndAuthorize(researchId, "view research reports");

    const report =
      await reportRepository.getLatestReportByProjectId(researchId);

    if (!report) {
      throw new AppError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: "No research report has been generated yet.",
        statusCode: 404,
      });
    }

    const url = new URL(request.url);
    const format = url.searchParams.get("format");

    if (format === "markdown") {
      const [sources, claims] = await Promise.all([
        sourceRepository.getSourcesByProject(researchId),
        claimRepository.getClaimsByProjectId(researchId),
      ]);

      const evidenceRows = await evidenceRepository.getEvidenceByClaimIds(
        claims.map((claim) => claim.id),
      );

      const sourcesById = new Map(sources.map((source) => [source.id, source]));
      const evidenceById = new Map<string, ReportEvidenceFootnote>();

      for (const ev of evidenceRows) {
        const source = sourcesById.get(ev.researchSourceId);
        evidenceById.set(ev.id, {
          id: ev.id,
          relationship: ev.relationship,
          excerpt: ev.excerpt,
          sourceTitle: source?.title ?? "Unknown source",
          sourceUrl: source?.url ?? null,
          sourceDomain: source?.domain ?? null,
        });
      }

      const markdown = renderReportMarkdown({
        title: report.title,
        version: report.version,
        executiveSummary: report.executiveSummary,
        sections: report.sections,
        openConflicts: report.openConflicts,
        evidenceById,
      });

      const filename = `${sanitizeFilename(report.title)}-v${report.version}.md`;

      return new Response(markdown, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const citations = await reportRepository.getReportCitations(report.id);

    return successResponse({
      report,
      citations,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
