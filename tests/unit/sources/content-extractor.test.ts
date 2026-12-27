import { describe, it, expect } from "vitest";

import {
  extractContent,
  ContentExtractionError,
  EXTRACTION_VERSION,
} from "@/server/sources/content-extractor";

const ORIGINAL_URL = "https://example.com/self-hosting";

const sampleHtml = `
<!DOCTYPE html>
<html>
  <head>
    <title>Self-hosting Documentation</title>

    <link
      rel="canonical"
      href="https://example.com/self-hosting"
    />

    <meta name="author" content="John Doe" />

    <meta
      property="article:published_time"
      content="2026-01-15T10:00:00Z"
    />

    <meta
      name="description"
      content="Learn how to self-host the application."
    />

    <style>
      body { display: none; }
    </style>
  </head>

  <body>
    <header>
      Website Header
    </header>

    <nav>
      Products | Pricing | Documentation
    </nav>

    <main>
      <article>
        <h1>Self-hosting</h1>

        <p>
          You can run this application on your own infrastructure.
        </p>

        <h2>Requirements</h2>

        <p>
          You need a server and a supported database.
        </p>

        <ul>
          <li>Node.js</li>
          <li>PostgreSQL</li>
        </ul>
      </article>
    </main>

    <footer>
      Copyright information
    </footer>

    <script>
      console.log("This should not appear in extracted content");
    </script>
  </body>
</html>
`;

describe("extractContent", () => {
  describe("successful extraction", () => {
    it("extracts the page title", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.title).toBe("Self-hosting");
    });

    it("extracts the main article content", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.content).toContain("Self-hosting");

      expect(result.content).toContain(
        "You can run this application on your own infrastructure.",
      );

      expect(result.content).toContain(
        "You need a server and a supported database.",
      );
    });

    it("extracts headings", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.headings).toContain("Self-hosting");
      expect(result.headings).toContain("Requirements");
    });

    it("extracts paragraphs", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.paragraphs).toContain(
        "You can run this application on your own infrastructure.",
      );

      expect(result.paragraphs).toContain(
        "You need a server and a supported database.",
      );
    });

    it("extracts list items", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.lists).toContain("Node.js");
      expect(result.lists).toContain("PostgreSQL");
    });
  });

  describe("metadata extraction", () => {
    it("extracts the canonical URL", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.canonicalUrl).toBe("https://example.com/self-hosting");
    });

    it("extracts the author", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.author).toBe("John Doe");
    });

    it("extracts the publication date", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.publishedAt).toBeInstanceOf(Date);

      expect(result.publishedAt?.toISOString()).toBe(
        "2026-01-15T10:00:00.000Z",
      );
    });

    it("extracts the description", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.description).toBe(
        "Learn how to self-host the application.",
      );
    });

    it("uses the original URL when no canonical URL exists", () => {
      const html = `
        <html>
          <head>
            <title>Example Article</title>
          </head>
          <body>
            <article>
              <h1>Example Article</h1>
              <p>This is enough meaningful article content.</p>
            </article>
          </body>
        </html>
      `;

      const result = extractContent(html, ORIGINAL_URL);

      expect(result.canonicalUrl).toBe(ORIGINAL_URL);
    });

    it("falls back to the original URL for an invalid canonical URL", () => {
      const html = `
        <html>
          <head>
            <title>Example Article</title>
            <link rel="canonical" href="javascript:alert(1)" />
          </head>
          <body>
            <article>
              <h1>Example Article</h1>
              <p>This is enough meaningful article content.</p>
            </article>
          </body>
        </html>
      `;

      const result = extractContent(html, ORIGINAL_URL);

      expect(result.canonicalUrl).toBe(ORIGINAL_URL);
    });
  });

  describe("unwanted HTML removal", () => {
    it("does not include navigation content", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.content).not.toContain("Products");
      expect(result.content).not.toContain("Pricing");
    });

    it("does not include footer content", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.content).not.toContain("Copyright information");
    });

    it("does not include script content", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.content).not.toContain("console.log");
    });

    it("does not include style content", () => {
      const result = extractContent(sampleHtml, ORIGINAL_URL);

      expect(result.content).not.toContain("display: none");
    });
  });

  describe("error handling", () => {
    it("rejects empty HTML", () => {
      expect(() => extractContent("", ORIGINAL_URL)).toThrow(
        ContentExtractionError,
      );
    });

    it("rejects whitespace-only HTML", () => {
      expect(() => extractContent("   ", ORIGINAL_URL)).toThrow(
        ContentExtractionError,
      );
    });

    it("returns EMPTY_CONTENT when no meaningful article exists", () => {
      const html = `
        <html>
          <head>
            <title>Empty Page</title>
          </head>
          <body>
            <nav>Navigation only</nav>
            <footer>Footer only</footer>
          </body>
        </html>
      `;

      try {
        extractContent(html, ORIGINAL_URL);

        expect.fail("Expected extraction to fail");
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError);

        expect(error).toMatchObject({
          code: "EMPTY_CONTENT",
        });
      }
    });

    it("does not fail when optional metadata is missing", () => {
      const html = `
        <html>
          <head>
            <title>Simple Article</title>
          </head>
          <body>
            <article>
              <h1>Simple Article</h1>
              <p>This is a simple article with meaningful content.</p>
            </article>
          </body>
        </html>
      `;

      const result = extractContent(html, ORIGINAL_URL);

      expect(result.author).toBeNull();
      expect(result.publishedAt).toBeNull();
      expect(result.description).toBeNull();
    });
  });

  describe("extraction version", () => {
    it("exports the current extraction version", () => {
      expect(EXTRACTION_VERSION).toBe("1.0.0");
    });
  });
});
