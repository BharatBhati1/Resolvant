import "server-only";

import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";

export interface ExtractedContent {
  title: string;
  content: string;
  headings: string[];
  paragraphs: string[];
  lists: string[];
  canonicalUrl: string;
  author: string | null;
  publishedAt: Date | null;
  description: string | null;
}

export type ContentExtractionErrorCode =
  | "INVALID_HTML"
  | "EMPTY_CONTENT"
  | "EXTRACTION_FAILED";

export class ContentExtractionError extends Error {
  constructor(
    message: string,
    public readonly code: ContentExtractionErrorCode,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ContentExtractionError";
  }
}

const EXTRACTION_VERSION = "1.0.0";

function cleanText(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function getMetaContent(
  document: Document,
  selectors: string[],
): string | null {
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    const value = cleanText(element?.getAttribute("content"));

    if (value) {
      return value;
    }
  }

  return null;
}

function getCanonicalUrl(document: Document, originalUrl: string): string {
  const canonical = document.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  )?.href;

  if (!canonical) {
    return originalUrl;
  }

  try {
    const url = new URL(canonical, originalUrl);

    if (!["http:", "https:"].includes(url.protocol)) {
      return originalUrl;
    }

    return url.toString();
  } catch {
    return originalUrl;
  }
}

function parsePublicationDate(document: Document): Date | null {
  const selectors = [
    'meta[property="article:published_time"]',
    'meta[name="datePublished"]',
    'meta[name="date"]',
    'meta[itemprop="datePublished"]',
    "time[datetime]",
  ];

  for (const selector of selectors) {
    const element = document.querySelector(selector);

    const value =
      element?.getAttribute("content") ?? element?.getAttribute("datetime");

    if (!value) {
      continue;
    }

    const date = new Date(value);

    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }

  return null;
}

function extractAuthor(document: Document): string | null {
  return getMetaContent(document, [
    'meta[name="author"]',
    'meta[property="article:author"]',
    'meta[name="article:author"]',
  ]);
}

function extractDescription(document: Document): string | null {
  return getMetaContent(document, [
    'meta[name="description"]',
    'meta[property="og:description"]',
    'meta[name="twitter:description"]',
  ]);
}

/**
 * Extract the best available article title.
 *
 * Prefer the actual article heading over the
 * browser document title.
 */
function extractTitle(
  document: Document,
  articleTitle: string | null | undefined,
): string {
  const heading = cleanText(
    document.querySelector("main h1, article h1, h1")?.textContent,
  );

  if (heading) {
    return heading;
  }

  return cleanText(articleTitle) || cleanText(document.title);
}

/**
 * Extract structured research content from fetched HTML.
 *
 * This function does not perform network requests.
 * HTML must already have been fetched and validated
 * by source-fetcher.ts.
 */
export function extractContent(
  html: string,
  originalUrl: string,
): ExtractedContent {
  if (!html || !html.trim()) {
    throw new ContentExtractionError(
      "HTML content cannot be empty.",
      "INVALID_HTML",
    );
  }

  let dom: JSDOM;

  try {
    dom = createDocument(html, originalUrl);
  } catch (error) {
    throw new ContentExtractionError(
      "Unable to parse webpage HTML.",
      "INVALID_HTML",
      { cause: error },
    );
  }

  const { document } = dom.window;

  try {
    const canonicalUrl = getCanonicalUrl(document, originalUrl);
    const author = extractAuthor(document);
    const publishedAt = parsePublicationDate(document);
    const description = extractDescription(document);

    const reader = new Readability(document.cloneNode(true) as Document);

    const article = reader.parse();

    if (!article) {
      throw new ContentExtractionError(
        "Unable to extract meaningful webpage content.",
        "EMPTY_CONTENT",
      );
    }

    const articleHtml = article.content ?? "";

    if (!articleHtml.trim()) {
      throw new ContentExtractionError(
        "Unable to extract meaningful webpage content.",
        "EMPTY_CONTENT",
      );
    }

    const articleDom = new JSDOM(articleHtml);
    const articleDocument = articleDom.window.document;

    try {
      // Extract headings from the original document
      // and the Readability article.
      const originalHeading = cleanText(
        document.querySelector("main h1, article h1, h1")?.textContent,
      );

      const extractedHeadings = Array.from(
        articleDocument.querySelectorAll("h1, h2, h3, h4, h5, h6"),
      )
        .map((element) => cleanText(element.textContent))
        .filter(Boolean);

      const headings = [
        ...new Set(
          [originalHeading, ...extractedHeadings].filter(
            (heading): heading is string => Boolean(heading),
          ),
        ),
      ];

      const paragraphs = Array.from(articleDocument.querySelectorAll("p"))
        .map((element) => cleanText(element.textContent))
        .filter(Boolean);

      const lists = Array.from(articleDocument.querySelectorAll("li"))
        .map((element) => cleanText(element.textContent))
        .filter(Boolean);

      const articleText = cleanText(article.textContent);

      // Reject pages without meaningful extracted text.
      // A title or metadata alone is not sufficient.
      if (!articleText || articleText.length < 20) {
        throw new ContentExtractionError(
          "Unable to extract meaningful webpage content.",
          "EMPTY_CONTENT",
        );
      }
      // Include the main heading when Readability
      // removes it from the extracted article HTML.
      const contentParts = [originalHeading, articleText].filter(Boolean);

      const content = cleanText([...new Set(contentParts)].join("\n\n"));

      if (!content || content.length < 20) {
        throw new ContentExtractionError(
          "Unable to extract meaningful webpage content.",
          "EMPTY_CONTENT",
        );
      }

      const title = extractTitle(document, article.title);

      if (!title) {
        throw new ContentExtractionError(
          "The webpage does not contain a usable title.",
          "EMPTY_CONTENT",
        );
      }

      return {
        title,
        content,
        headings,
        paragraphs,
        lists,
        canonicalUrl,
        author,
        publishedAt,
        description,
      };
    } finally {
      articleDom.window.close();
    }
  } catch (error) {
    if (error instanceof ContentExtractionError) {
      throw error;
    }

    throw new ContentExtractionError(
      "An unexpected error occurred during content extraction.",
      "EXTRACTION_FAILED",
      { cause: error },
    );
  } finally {
    dom.window.close();
  }
}
function createDocument(html: string, url: string): JSDOM {
  return new JSDOM(html, {
    url,
    contentType: "text/html",
  });
}

export { EXTRACTION_VERSION };
