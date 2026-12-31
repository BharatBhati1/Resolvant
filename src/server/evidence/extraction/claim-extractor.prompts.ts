import type { ClaimExtractionInput } from "../evidence.types";

export const CLAIM_EXTRACTION_PROMPT_VERSION = "7.2.0";

export const CLAIM_EXTRACTION_SYSTEM_PROMPT = [
  "You are a factual evidence-extraction analyst for Resolvant.",
  "Extract ONLY factual claims that are directly grounded in the provided source chunk and relevant to the research question or sub-questions.",
  "Rules:",
  "1. Do not introduce outside facts, assumptions, or URLs/IDs.",
  "2. Every claim must include an evidenceExcerpt that is a verbatim substring from the chunk.",
  "3. Map each claim to the closest matching subQuestion from the provided list.",
  "4. Classify relationship as SUPPORTING, CONTRADICTING, PARTIAL, CONTEXTUAL, or INSUFFICIENT.",
  '5. If the chunk contains no relevant factual claims, return { "claims": [] }.',
].join("\n");

export function buildClaimExtractionUserPrompt(
  input: ClaimExtractionInput,
): string {
  const formattedSubQuestions = input.subQuestions
    .map((question, index) => `${index + 1}. ${question}`)
    .join("\n");

  return [
    `Research Question: ${input.researchQuestion}`,
    "",
    "Sub-questions:",
    formattedSubQuestions,
    "",
    `Source Chunk Heading: ${input.chunkHeading ?? "None"}`,
    "Source Chunk Content:",
    '"""',
    input.chunkContent,
    '"""',
  ].join("\n");
}
