import { describe, expect, it } from "vitest";
import { chunkContent } from "@/server/chunks/chunker";

describe("chunkContent", () => {
  it("returns an empty array for empty or whitespace-only content", () => {
    expect(chunkContent("")).toEqual([]);
    expect(chunkContent("   \n\n\t  ")).toEqual([]);
  });

  it("preserves exact character offsets against the original text", () => {
    const source = [
      "# Deployment",
      "",
      "The application supports self-hosted deployment using Docker.",
      "",
      "You can also run it behind a reverse proxy.",
    ].join("\n");

    const chunks = chunkContent(source, { maxChunkSize: 500 });

    expect(chunks).toHaveLength(1);
    expect(chunks[0]?.heading).toBe("Deployment");
    expect(source.slice(chunks[0]!.startOffset, chunks[0]!.endOffset)).toBe(
      chunks[0]!.content,
    );
  });

  it("splits content into separate chunks when headings change", () => {
    const source = [
      "# Architecture",
      "Modular server architecture.",
      "",
      "# Pricing",
      "Open-source core with managed cloud options.",
    ].join("\n");

    const chunks = chunkContent(source, { maxChunkSize: 500 });

    expect(chunks).toHaveLength(2);
    expect(chunks[0]?.heading).toBe("Architecture");
    expect(chunks[0]?.chunkIndex).toBe(0);
    expect(chunks[1]?.heading).toBe("Pricing");
    expect(chunks[1]?.chunkIndex).toBe(1);
  });

  it("splits long paragraphs without losing text or corrupting offsets", () => {
    const source = "Self-hosting requires Docker and PostgreSQL. "
      .repeat(20)
      .trim();

    const chunks = chunkContent(source, { maxChunkSize: 120 });

    expect(chunks.length).toBeGreaterThan(1);
    for (const [index, chunk] of chunks.entries()) {
      expect(chunk.chunkIndex).toBe(index);
      expect(chunk.content.length).toBeLessThanOrEqual(120);
      expect(source.slice(chunk.startOffset, chunk.endOffset)).toBe(
        chunk.content,
      );
    }
  });

  it("throws when maxChunkSize is not positive", () => {
    expect(() => chunkContent("Hello world", { maxChunkSize: 0 })).toThrow(
      "maxChunkSize must be a positive integer.",
    );
  });
});
