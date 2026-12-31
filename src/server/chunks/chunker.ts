import type { ChunkResult } from "./chunk.types";

export interface ChunkerOptions {
  /** Target maximum character length per chunk. Defaults to 1500. */
  maxChunkSize?: number;
}

const DEFAULT_MAX_CHUNK_SIZE = 1500;

interface Section {
  heading: string | null;
  startOffset: number;
  endOffset: number;
}

function splitIntoSections(content: string): Section[] {
  const lines = content.split("\n");
  const sections: Section[] = [];

  let currentHeading: string | null = null;
  let sectionStart: number | null = null;
  let sectionEnd: number | null = null;
  let cursor = 0;

  const flush = (): void => {
    if (
      sectionStart === null ||
      sectionEnd === null ||
      sectionEnd <= sectionStart
    ) {
      return;
    }
    sections.push({
      heading: currentHeading,
      startOffset: sectionStart,
      endOffset: sectionEnd,
    });
    sectionStart = null;
    sectionEnd = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/\r$/, "");
    const lineStart = cursor;
    const lineEnd = lineStart + line.length;
    cursor += rawLine.length + 1; // +1 for the '\n' delimiter

    const trimmed = line.trim();
    if (trimmed.length === 0) {
      continue;
    }

    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flush();
      currentHeading = headingMatch[2]!.trim();
    }

    if (sectionStart === null) {
      sectionStart = lineStart;
    }
    sectionEnd = lineEnd;
  }

  flush();
  return sections;
}

export function chunkContent(
  content: string,
  options: ChunkerOptions = {},
): ChunkResult[] {
  const maxChunkSize = options.maxChunkSize ?? DEFAULT_MAX_CHUNK_SIZE;

  if (maxChunkSize <= 0) {
    throw new Error("maxChunkSize must be a positive integer.");
  }

  if (content.trim().length === 0) {
    return [];
  }

  const sections = splitIntoSections(content);
  const chunks: ChunkResult[] = [];

  for (const section of sections) {
    const sectionLength = section.endOffset - section.startOffset;

    if (sectionLength <= maxChunkSize) {
      chunks.push({
        chunkIndex: chunks.length,
        content: content.slice(section.startOffset, section.endOffset),
        heading: section.heading,
        startOffset: section.startOffset,
        endOffset: section.endOffset,
      });
      continue;
    }

    let pos = section.startOffset;
    while (pos < section.endOffset) {
      let sliceEnd = Math.min(pos + maxChunkSize, section.endOffset);

      if (sliceEnd < section.endOffset) {
        const lastSpace = content.lastIndexOf(" ", sliceEnd);
        if (lastSpace > pos) {
          sliceEnd = lastSpace;
        }
      }

      const sliceText = content.slice(pos, sliceEnd);
      const leadingWs = sliceText.search(/\S/);
      const actualStart = pos + (leadingWs === -1 ? 0 : leadingWs);
      const actualEnd = sliceEnd;

      if (actualEnd > actualStart) {
        chunks.push({
          chunkIndex: chunks.length,
          content: content.slice(actualStart, actualEnd),
          heading: section.heading,
          startOffset: actualStart,
          endOffset: actualEnd,
        });
      }

      pos = sliceEnd;
      while (pos < section.endOffset && /\s/.test(content[pos]!)) {
        pos++;
      }
    }
  }

  return chunks;
}
