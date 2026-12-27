import "server-only";

import {
  Agent,
  fetch as undiciFetch,
  type Response as UndiciResponse,
} from "undici";
import { validateUrl } from "./url-validator";

export interface SourceFetcherOptions {
  timeoutMs?: number;
  maxResponseBytes?: number;
  maxRedirects?: number;
}

export interface FetchedSource {
  url: string;
  html: string;
  statusCode: number;
  contentType: string;
}

export type SourceFetchErrorCode =
  | "INVALID_URL"
  | "BLOCKED_URL"
  | "DNS_LOOKUP_FAILED"
  | "HTTP_ERROR"
  | "REDIRECT_LIMIT"
  | "TIMEOUT"
  | "RESPONSE_TOO_LARGE"
  | "UNSUPPORTED_CONTENT_TYPE"
  | "FETCH_FAILED";

export class SourceFetchError extends Error {
  constructor(
    message: string,
    public readonly code: SourceFetchErrorCode,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "SourceFetchError";
  }
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const DEFAULT_MAX_REDIRECTS = 5;

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * Create an HTTP agent that uses only previously
 * validated IP addresses.
 *
 * This prevents a second DNS lookup from resolving
 * the hostname to an unexpected private address.
 */
function createPinnedAgent(
  addresses: Array<{
    address: string;
    family: 4 | 6;
  }>,
): Agent {
  if (addresses.length === 0) {
    throw new SourceFetchError(
      "No validated IP addresses available.",
      "DNS_LOOKUP_FAILED",
    );
  }

  return new Agent({
    connect: {
      lookup: (_hostname, options, callback) => {
        if (options.all) {
          callback(null, addresses);
          return;
        }

        const selected = addresses.find(
          (entry) =>
            !options.family ||
            options.family === 0 ||
            entry.family === options.family,
        );

        if (!selected) {
          callback(
            Object.assign(new Error("No matching validated IP address."), {
              code: "ENOTFOUND",
            }),
            "",
            0,
          );
          return;
        }

        callback(null, selected.address, selected.family);
      },
    },
  });
}

/**
 * Read HTML with a strict response-size limit.
 *
 * The limit is enforced while streaming, not just
 * through the Content-Length header.
 */
async function readHtml(
  response: UndiciResponse,
  maxResponseBytes: number,
): Promise<string> {
  const contentLength = response.headers.get("content-length");

  if (contentLength !== null) {
    const size = Number(contentLength);

    if (Number.isFinite(size) && size > maxResponseBytes) {
      await response.body?.cancel();

      throw new SourceFetchError(
        "The webpage exceeds the maximum response size.",
        "RESPONSE_TOO_LARGE",
      );
    }
  }

  if (!response.body) {
    return "";
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];

  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (totalBytes > maxResponseBytes) {
        await reader.cancel();

        throw new SourceFetchError(
          "The webpage exceeds the maximum response size.",
          "RESPONSE_TOO_LARGE",
        );
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);

  let offset = 0;

  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder("utf-8", {
    fatal: false,
  }).decode(combined);
}

/**
 * Fetch a webpage safely.
 *
 * Flow:
 * 1. Validate URL and DNS addresses.
 * 2. Pin validated addresses to the connection.
 * 3. Fetch the HTTP response.
 * 4. Validate redirects and response.
 * 5. Enforce response-size limits.
 * 6. Return HTML.
 */
export async function fetchSource(
  inputUrl: string,
  options: SourceFetcherOptions = {},
): Promise<FetchedSource> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const maxResponseBytes =
    options.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES;

  const maxRedirects = options.maxRedirects ?? DEFAULT_MAX_REDIRECTS;

  if (
    !Number.isInteger(timeoutMs) ||
    timeoutMs < 1 ||
    !Number.isInteger(maxResponseBytes) ||
    maxResponseBytes < 1 ||
    !Number.isInteger(maxRedirects) ||
    maxRedirects < 0 ||
    maxRedirects > 10
  ) {
    throw new TypeError("Invalid source fetcher configuration.");
  }

  const deadline = Date.now() + timeoutMs;

  let currentUrl = inputUrl;

  for (let redirectCount = 0; ; redirectCount++) {
    const remainingMs = deadline - Date.now();

    if (remainingMs <= 0) {
      throw new SourceFetchError("The webpage request timed out.", "TIMEOUT");
    }

    // Validate every destination, including redirects.
    const destination = await validateUrl(currentUrl);

    const agent = createPinnedAgent(destination.addresses);

    let response: UndiciResponse;

    try {
      response = await undiciFetch(destination.url, {
        method: "GET",
        dispatcher: agent,
        redirect: "manual",
        signal: AbortSignal.timeout(remainingMs),
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "User-Agent": "ResearchBot/1.0",
        },
      });
    } catch (error) {
      await agent.close();

      if (
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError")
      ) {
        throw new SourceFetchError(
          "The webpage request timed out.",
          "TIMEOUT",
          { cause: error },
        );
      }

      throw new SourceFetchError(
        "Unable to fetch the webpage.",
        "FETCH_FAILED",
        { cause: error },
      );
    }

    // Handle redirects manually.
    if (REDIRECT_STATUSES.has(response.status)) {
      const location = response.headers.get("location");

      await response.body?.cancel();
      await agent.close();

      if (!location) {
        throw new SourceFetchError(
          "The redirect has no destination.",
          "HTTP_ERROR",
        );
      }

      if (redirectCount >= maxRedirects) {
        throw new SourceFetchError(
          "Maximum redirect limit exceeded.",
          "REDIRECT_LIMIT",
        );
      }

      try {
        currentUrl = new URL(location, destination.url).toString();
      } catch {
        throw new SourceFetchError(
          "Invalid redirect destination.",
          "INVALID_URL",
        );
      }

      continue;
    }

    try {
      if (!response.ok) {
        await response.body?.cancel();

        throw new SourceFetchError(
          `Webpage returned HTTP ${response.status}.`,
          "HTTP_ERROR",
        );
      }

      const contentType =
        response.headers.get("content-type")?.toLowerCase() ?? "";

      if (
        !contentType.includes("text/html") &&
        !contentType.includes("application/xhtml+xml")
      ) {
        await response.body?.cancel();

        throw new SourceFetchError(
          "The response is not an HTML webpage.",
          "UNSUPPORTED_CONTENT_TYPE",
        );
      }

      const html = await readHtml(response, maxResponseBytes);

      return {
        url: destination.url.toString(),
        html,
        statusCode: response.status,
        contentType,
      };
    } finally {
      await agent.close();
    }
  }
}
