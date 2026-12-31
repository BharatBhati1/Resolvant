import type { ClaimRelationship } from "../evidence.types";

export type EvidenceVerificationStatus = "VERIFIED" | "REJECTED";

export type EvidenceMatchStrategy = "EXACT" | "WHITESPACE_NORMALIZED";

export type EvidenceRejectionReason =
  | "EMPTY_EXCERPT"
  | "NOT_FOUND"
  | "AMBIGUOUS_MATCH";

export interface ValidateEvidenceExcerptInput {
  chunkContent: string;
  chunkStartOffset?: number;
  excerpt: string;
  relationship: ClaimRelationship;
  /** Reject if the excerpt appears more than once in the chunk. Defaults to false. */
  requireUniqueMatch?: boolean;
}

export interface VerifiedEvidenceExcerpt {
  status: "VERIFIED";
  matchStrategy: EvidenceMatchStrategy;
  /** Exact substring sliced from the raw chunk text (never AI-rewritten). */
  verifiedExcerpt: string;
  /** Offset relative to the start of `chunkContent`. */
  chunkStartOffset: number;
  chunkEndOffset: number;
  /** Offset relative to the full extracted source text when `chunkStartOffset` is provided. */
  sourceStartOffset: number;
  sourceEndOffset: number;
  relationship: ClaimRelationship;
}

export interface RejectedEvidenceExcerpt {
  status: "REJECTED";
  reason: EvidenceRejectionReason;
  excerpt: string;
  relationship: ClaimRelationship;
}

export type EvidenceValidationResult =
  | VerifiedEvidenceExcerpt
  | RejectedEvidenceExcerpt;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findAllExactMatches(haystack: string, needle: string): number[] {
  const indices: number[] = [];
  let fromIndex = 0;

  while (fromIndex <= haystack.length - needle.length) {
    const idx = haystack.indexOf(needle, fromIndex);
    if (idx === -1) break;
    indices.push(idx);
    fromIndex = idx + 1;
  }

  return indices;
}

function findAllWhitespaceNormalizedMatches(
  haystack: string,
  excerpt: string,
): Array<{ start: number; end: number }> {
  const tokens = excerpt.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const pattern = tokens.map(escapeRegex).join("\\s+");
  const regex = new RegExp(pattern, "g");
  const matches: Array<{ start: number; end: number }> = [];

  let match: RegExpExecArray | null;
  while ((match = regex.exec(haystack)) !== null) {
    matches.push({
      start: match.index,
      end: match.index + match[0].length,
    });
    if (match[0].length === 0) {
      regex.lastIndex++;
    }
  }

  return matches;
}

/**
 * Deterministically verifies an AI-supplied evidence excerpt against raw chunk
 * content and computes exact character offsets without normalization drift.
 */
export function validateEvidenceExcerpt(
  input: ValidateEvidenceExcerptInput,
): EvidenceValidationResult {
  const chunkBaseOffset = input.chunkStartOffset ?? 0;
  const requireUnique = input.requireUniqueMatch ?? false;

  const trimmedExcerpt = input.excerpt.trim();
  if (trimmedExcerpt.length === 0) {
    return {
      status: "REJECTED",
      reason: "EMPTY_EXCERPT",
      excerpt: input.excerpt,
      relationship: input.relationship,
    };
  }

  // 1. Try exact substring match first.
  const exactIndices = findAllExactMatches(input.chunkContent, trimmedExcerpt);
  if (exactIndices.length > 0) {
    if (requireUnique && exactIndices.length > 1) {
      return {
        status: "REJECTED",
        reason: "AMBIGUOUS_MATCH",
        excerpt: input.excerpt,
        relationship: input.relationship,
      };
    }

    const start = exactIndices[0]!;
    const end = start + trimmedExcerpt.length;

    return {
      status: "VERIFIED",
      matchStrategy: "EXACT",
      verifiedExcerpt: input.chunkContent.slice(start, end),
      chunkStartOffset: start,
      chunkEndOffset: end,
      sourceStartOffset: chunkBaseOffset + start,
      sourceEndOffset: chunkBaseOffset + end,
      relationship: input.relationship,
    };
  }

  // 2. Fallback: whitespace-normalized regex against raw chunk text.
  const normalizedMatches = findAllWhitespaceNormalizedMatches(
    input.chunkContent,
    trimmedExcerpt,
  );
  if (normalizedMatches.length > 0) {
    if (requireUnique && normalizedMatches.length > 1) {
      return {
        status: "REJECTED",
        reason: "AMBIGUOUS_MATCH",
        excerpt: input.excerpt,
        relationship: input.relationship,
      };
    }

    const { start, end } = normalizedMatches[0]!;

    return {
      status: "VERIFIED",
      matchStrategy: "WHITESPACE_NORMALIZED",
      verifiedExcerpt: input.chunkContent.slice(start, end),
      chunkStartOffset: start,
      chunkEndOffset: end,
      sourceStartOffset: chunkBaseOffset + start,
      sourceEndOffset: chunkBaseOffset + end,
      relationship: input.relationship,
    };
  }

  return {
    status: "REJECTED",
    reason: "NOT_FOUND",
    excerpt: input.excerpt,
    relationship: input.relationship,
  };
}
