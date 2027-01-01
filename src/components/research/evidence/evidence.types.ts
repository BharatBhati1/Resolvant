export type FindingStatus =
  | "SUPPORTED"
  | "PARTIALLY_SUPPORTED"
  | "CONFLICTING"
  | "INSUFFICIENT_EVIDENCE";

export type EvidenceRelationship =
  | "SUPPORTING"
  | "CONTRADICTING"
  | "PARTIAL"
  | "CONTEXTUAL"
  | "INSUFFICIENT";

export interface ResearchFindingItem {
  id: string;
  researchProjectId: string;
  subQuestion: string;
  content: string;
  status: FindingStatus;
  createdAt: string;
}

export interface ResearchClaimItem {
  id: string;
  researchProjectId: string;
  subQuestion: string;
  text: string;
  createdAt: string;
}

export interface EnrichedEvidenceItem {
  id: string;
  claimId: string;
  researchSourceId: string;
  researchChunkId: string;
  excerpt: string;
  relationship: EvidenceRelationship;
  startOffset: number;
  endOffset: number;
  createdAt: string;
  sourceTitle: string;
  sourceUrl: string | null;
  sourceDomain: string | null;
  sourcePublishedAt: string | null;
}

export interface ResearchEvidenceResponse {
  researchId: string;
  totals: {
    findings: number;
    claims: number;
    evidence: number;
  };
  findings: ResearchFindingItem[];
  claims: ResearchClaimItem[];
  evidence: EnrichedEvidenceItem[];
}
