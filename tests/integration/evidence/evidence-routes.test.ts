import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getSessionMock,
  headersMock,
  getResearchByIdMock,
  getResearchPlanMock,
  getSourcesByProjectMock,
  chunkAndStoreSourceMock,
  processChunkEvidenceMock,
  generateFindingsForProjectMock,
  replaceProjectAnalysisDataMock,
  getClaimsByProjectIdMock,
  getEvidenceByClaimIdsMock,
  getFindingsByProjectIdMock,
} = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  headersMock: vi.fn(async () => new Headers()),
  getResearchByIdMock: vi.fn(),
  getResearchPlanMock: vi.fn(),
  getSourcesByProjectMock: vi.fn(),
  chunkAndStoreSourceMock: vi.fn(),
  processChunkEvidenceMock: vi.fn(),
  generateFindingsForProjectMock: vi.fn(),
  replaceProjectAnalysisDataMock: vi.fn(),
  getClaimsByProjectIdMock: vi.fn(),
  getEvidenceByClaimIdsMock: vi.fn(),
  getFindingsByProjectIdMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: headersMock,
}));

vi.mock("@/lib/auth/auth", () => ({
  auth: {
    api: {
      getSession: getSessionMock,
    },
  },
}));

vi.mock("@/server/services/research.service", () => ({
  getResearchById: getResearchByIdMock,
}));

vi.mock("@/server/planning/planning.service", () => ({
  getResearchPlan: getResearchPlanMock,
}));

vi.mock("@/server/sources/source.repository", () => ({
  sourceRepository: {
    getSourcesByProject: getSourcesByProjectMock,
  },
}));

vi.mock("@/server/chunks/chunk.service", () => ({
  chunkAndStoreSource: chunkAndStoreSourceMock,
}));

vi.mock("@/server/evidence/services/evidence.service", () => ({
  processChunkEvidence: processChunkEvidenceMock,
}));

vi.mock("@/server/evidence/services/analysis.service", () => ({
  generateFindingsForProject: generateFindingsForProjectMock,
}));

vi.mock("@/server/evidence/repositories/claim.repository", () => ({
  claimRepository: {
    replaceProjectAnalysisData: replaceProjectAnalysisDataMock,
    getClaimsByProjectId: getClaimsByProjectIdMock,
  },
}));

vi.mock("@/server/evidence/repositories/evidence.repository", () => ({
  evidenceRepository: {
    getEvidenceByClaimIds: getEvidenceByClaimIdsMock,
  },
}));

vi.mock("@/server/evidence/repositories/finding.repository", () => ({
  findingRepository: {
    getFindingsByProjectId: getFindingsByProjectIdMock,
  },
}));

import { POST as analyzePost } from "@/app/api/research/[researchId]/analyze/route";
import { GET as evidenceGet } from "@/app/api/research/[researchId]/evidence/route";

const VALID_ID = "11111111-1111-4111-8111-111111111111";
const SOURCE_ID = "22222222-2222-4222-8222-222222222222";
const CHUNK_ID = "33333333-3333-4333-8333-333333333333";
const CLAIM_ID = "44444444-4444-4444-8444-444444444444";

function makeContext(researchId: string) {
  return {
    params: Promise.resolve({ researchId }),
  };
}

describe("Phase 7 evidence routes integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getResearchPlanMock.mockReset();
    getSourcesByProjectMock.mockReset();

    getSessionMock.mockResolvedValue({
      user: { id: "user-1" },
    });
    getResearchByIdMock.mockResolvedValue({
      id: VALID_ID,
      userId: "user-1",
      question: "Does the platform support self-hosting?",
    });
  });

  describe("POST /api/research/[researchId]/analyze", () => {
    it("returns 401 when unauthenticated", async () => {
      getSessionMock.mockResolvedValueOnce(null);

      const res = await analyzePost(
        new Request("http://localhost/api/research/x/analyze", {
          method: "POST",
        }),
        makeContext(VALID_ID),
      );
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 400 for an invalid researchId", async () => {
      const res = await analyzePost(
        new Request("http://localhost/api/research/bad/analyze", {
          method: "POST",
        }),
        makeContext("not-a-uuid"),
      );
      const body = await res.json();

      expect(res.status).toBe(400);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe("VALIDATION_ERROR");
    });

    it("returns 404 when research project is not owned by user or missing", async () => {
      getResearchByIdMock.mockResolvedValueOnce(null);

      const res = await analyzePost(
        new Request(`http://localhost/api/research/${VALID_ID}/analyze`, {
          method: "POST",
        }),
        makeContext(VALID_ID),
      );
      const body = await res.json();

      expect(res.status).toBe(404);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe("RESOURCE_NOT_FOUND");
      expect(getResearchByIdMock).toHaveBeenCalledWith(VALID_ID, "user-1");
    });

    it("returns 409 when plan is not approved", async () => {
      getResearchPlanMock.mockResolvedValueOnce({
        status: "DRAFT",
        planData: { subQuestions: ["Q1"] },
      });

      const res = await analyzePost(
        new Request(`http://localhost/api/research/${VALID_ID}/analyze`, {
          method: "POST",
        }),
        makeContext(VALID_ID),
      );
      const body = await res.json();

      expect(res.status).toBe(409);
      expect(body.error.code).toBe("CONFLICT");
    });

    it("returns 409 when no extracted sources exist", async () => {
      getResearchPlanMock.mockResolvedValueOnce({
        status: "approved",
        planData: { subQuestions: ["Q1"] },
      });
      getSourcesByProjectMock.mockResolvedValueOnce([
        { id: SOURCE_ID, status: "failed", extractedContent: null },
      ]);

      const res = await analyzePost(
        new Request(`http://localhost/api/research/${VALID_ID}/analyze`, {
          method: "POST",
        }),
        makeContext(VALID_ID),
      );
      const body = await res.json();

      expect(res.status).toBe(409);
      expect(body.error.code).toBe("CONFLICT");
      expect(replaceProjectAnalysisDataMock).not.toHaveBeenCalled();
    });

    it("resets prior data, analyzes chunks, and returns 200 summary", async () => {
      getResearchPlanMock.mockResolvedValueOnce({
        status: "approved",
        planData: { subQuestions: ["Self-hosting?"] },
      });
      getSourcesByProjectMock.mockResolvedValueOnce([
        {
          id: SOURCE_ID,
          status: "extracted",
          extractedContent: "Docker deployment is supported.",
        },
      ]);
      chunkAndStoreSourceMock.mockResolvedValueOnce({
        chunkCount: 1,
        chunks: [
          {
            id: CHUNK_ID,
            researchSourceId: SOURCE_ID,
            chunkIndex: 0,
            content: "Docker deployment is supported.",
            heading: "Hosting",
            startOffset: 0,
            endOffset: 31,
            createdAt: new Date("2026-12-31T00:00:00.000Z"),
          },
        ],
      });
      processChunkEvidenceMock.mockResolvedValueOnce({
        sourceId: SOURCE_ID,
        chunkId: CHUNK_ID,
        extractedCount: 2,
        verifiedCount: 1,
        rejectedCount: 1,
      });
      generateFindingsForProjectMock.mockResolvedValueOnce([
        {
          id: "finding-1",
          researchProjectId: VALID_ID,
          subQuestion: "Self-hosting?",
          content: "Supported in official docs.",
          status: "SUPPORTED",
        },
      ]);

      const res = await analyzePost(
        new Request(`http://localhost/api/research/${VALID_ID}/analyze`, {
          method: "POST",
        }),
        makeContext(VALID_ID),
      );
      const body = await res.json();

      //   expect(res.status).toBe(200);
      expect(res.status, JSON.stringify(body)).toBe(200);

      expect(body.success).toBe(true);
      expect(replaceProjectAnalysisDataMock).toHaveBeenCalledWith(VALID_ID);
      expect(body.data).toMatchObject({
        researchId: VALID_ID,
        sourcesAnalyzed: 1,
        chunksProcessed: 1,
        claimsExtracted: 2,
        evidenceVerified: 1,
        excerptsRejected: 1,
        findingsCount: 1,
      });
    });
  });

  describe("GET /api/research/[researchId]/evidence", () => {
    it("returns 401 when unauthenticated", async () => {
      getSessionMock.mockResolvedValueOnce(null);

      const res = await evidenceGet(
        new Request(`http://localhost/api/research/${VALID_ID}/evidence`),
        makeContext(VALID_ID),
      );
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 400 for an invalid researchId", async () => {
      const res = await evidenceGet(
        new Request("http://localhost/api/research/bad/evidence"),
        makeContext("not-a-uuid"),
      );
      const body = await res.json();

      expect(res.status).toBe(400);
      expect(body.error.code).toBe("VALIDATION_ERROR");
    });

    it("returns 404 when research project is not owned by user or missing", async () => {
      getResearchByIdMock.mockResolvedValueOnce(null);

      const res = await evidenceGet(
        new Request(`http://localhost/api/research/${VALID_ID}/evidence`),
        makeContext(VALID_ID),
      );
      const body = await res.json();

      expect(res.status).toBe(404);
      expect(body.error.code).toBe("RESOURCE_NOT_FOUND");
    });

    it("returns 200 with enriched findings, claims, and evidence", async () => {
      getSourcesByProjectMock.mockResolvedValueOnce([
        {
          id: SOURCE_ID,
          title: "Official Docs",
          url: "https://example.com/docs",
          domain: "example.com",
          publishedAt: "2026-10-01",
        },
      ]);
      getClaimsByProjectIdMock.mockResolvedValueOnce([
        {
          id: CLAIM_ID,
          researchProjectId: VALID_ID,
          subQuestion: "Self-hosting?",
          text: "Supports Docker deployment.",
        },
      ]);
      getFindingsByProjectIdMock.mockResolvedValueOnce([
        {
          id: "finding-1",
          researchProjectId: VALID_ID,
          subQuestion: "Self-hosting?",
          content: "Supported in official docs.",
          status: "SUPPORTED",
        },
      ]);
      getEvidenceByClaimIdsMock.mockResolvedValueOnce([
        {
          id: "ev-1",
          claimId: CLAIM_ID,
          researchSourceId: SOURCE_ID,
          researchChunkId: CHUNK_ID,
          excerpt: "Docker deployment is supported.",
          relationship: "SUPPORTING",
          startOffset: 0,
          endOffset: 31,
        },
      ]);

      const res = await evidenceGet(
        new Request(`http://localhost/api/research/${VALID_ID}/evidence`),
        makeContext(VALID_ID),
      );
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.totals).toEqual({
        findings: 1,
        claims: 1,
        evidence: 1,
      });
      expect(body.data.evidence[0]).toMatchObject({
        sourceTitle: "Official Docs",
        sourceUrl: "https://example.com/docs",
        sourceDomain: "example.com",
        sourcePublishedAt: "2026-10-01",
      });
    });
  });
});
