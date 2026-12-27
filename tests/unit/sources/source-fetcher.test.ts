import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetch as undiciFetch, Response as UndiciResponse } from "undici";

import { fetchSource, SourceFetchError } from "@/server/sources/source-fetcher";
import { validateUrl } from "@/server/sources/url-validator";

vi.mock("@/server/sources/url-validator", () => ({ validateUrl: vi.fn() }));

vi.mock("undici", async (importOriginal) => {
  const actual = await importOriginal<typeof import("undici")>();

  return { ...actual, fetch: vi.fn() };
});

const mockedFetch = vi.mocked(undiciFetch);
const mockedValidateUrl = vi.mocked(validateUrl);

function createResponse(
  body: string,
  options: {
    status?: number;
    contentType?: string;
    headers?: Record<string, string>;
  } = {},
): UndiciResponse {
  return new UndiciResponse(body, {
    status: options.status ?? 200,
    headers: {
      "content-type": options.contentType ?? "text/html; charset=utf-8",
      ...options.headers,
    },
  });
}

function validDestination(url: string) {
  return {
    url: new URL(url),
    addresses: [{ address: "93.184.216.34", family: 4 as const }],
  };
}

describe("fetchSource", () => {
  const testUrl = "https://example.com/article";

  beforeEach(() => {
    vi.clearAllMocks();

    mockedValidateUrl.mockImplementation(async (url) => validDestination(url));
  });

  it("fetches HTML successfully", async () => {
    mockedFetch.mockResolvedValue(
      createResponse("<html><body>Hello</body></html>"),
    );

    const result = await fetchSource(testUrl);

    expect(result).toEqual({
      url: testUrl,
      html: "<html><body>Hello</body></html>",
      statusCode: 200,
      contentType: "text/html; charset=utf-8",
    });

    expect(mockedValidateUrl).toHaveBeenCalledWith(testUrl);
    expect(mockedFetch).toHaveBeenCalledOnce();
  });

  it("supports XHTML content types", async () => {
    mockedFetch.mockResolvedValue(
      createResponse("<html></html>", { contentType: "application/xhtml+xml" }),
    );

    const result = await fetchSource(testUrl);

    expect(result.html).toBe("<html></html>");
  });

  it("rejects invalid URLs", async () => {
    mockedValidateUrl.mockRejectedValue(
      new SourceFetchError("Invalid URL.", "INVALID_URL"),
    );

    await expect(fetchSource("invalid-url")).rejects.toMatchObject({
      code: "INVALID_URL",
    });

    expect(mockedFetch).not.toHaveBeenCalled();
  });

  it("rejects blocked URLs", async () => {
    mockedValidateUrl.mockRejectedValue(
      new SourceFetchError("Blocked URL.", "BLOCKED_URL"),
    );

    await expect(fetchSource("http://localhost")).rejects.toMatchObject({
      code: "BLOCKED_URL",
    });

    expect(mockedFetch).not.toHaveBeenCalled();
  });

  it("rejects DNS lookup failures", async () => {
    mockedValidateUrl.mockRejectedValue(
      new SourceFetchError("DNS lookup failed.", "DNS_LOOKUP_FAILED"),
    );

    await expect(fetchSource(testUrl)).rejects.toMatchObject({
      code: "DNS_LOOKUP_FAILED",
    });

    expect(mockedFetch).not.toHaveBeenCalled();
  });

  it("rejects non-success HTTP responses", async () => {
    mockedFetch.mockResolvedValue(createResponse("Not found", { status: 404 }));

    await expect(fetchSource(testUrl)).rejects.toMatchObject({
      code: "HTTP_ERROR",
    });
  });

  it("rejects server errors", async () => {
    mockedFetch.mockResolvedValue(
      createResponse("Internal server error", { status: 500 }),
    );

    await expect(fetchSource(testUrl)).rejects.toMatchObject({
      code: "HTTP_ERROR",
    });
  });

  it("rejects unsupported content types", async () => {
    mockedFetch.mockResolvedValue(
      createResponse('{"message":"hello"}', {
        contentType: "application/json",
      }),
    );

    await expect(fetchSource(testUrl)).rejects.toMatchObject({
      code: "UNSUPPORTED_CONTENT_TYPE",
    });
  });

  it("rejects oversized responses using Content-Length", async () => {
    mockedFetch.mockResolvedValue(
      createResponse("large response", {
        headers: { "content-length": "1000" },
      }),
    );

    await expect(
      fetchSource(testUrl, {
        maxResponseBytes: 100,
      }),
    ).rejects.toMatchObject({
      code: "RESPONSE_TOO_LARGE",
    });
  });

  it("rejects oversized streamed responses", async () => {
    mockedFetch.mockResolvedValue(createResponse("x".repeat(200)));

    await expect(
      fetchSource(testUrl, {
        maxResponseBytes: 100,
      }),
    ).rejects.toMatchObject({
      code: "RESPONSE_TOO_LARGE",
    });
  });

  it("follows redirects", async () => {
    const redirectedUrl = "https://example.com/final";

    mockedFetch
      .mockResolvedValueOnce(
        new UndiciResponse(null, {
          status: 302,
          headers: {
            location: redirectedUrl,
          },
        }),
      )
      .mockResolvedValueOnce(createResponse("<html>Final page</html>"));

    const result = await fetchSource(testUrl);

    expect(result.url).toBe(redirectedUrl);
    expect(result.html).toBe("<html>Final page</html>");

    expect(mockedValidateUrl).toHaveBeenNthCalledWith(1, testUrl);

    expect(mockedValidateUrl).toHaveBeenNthCalledWith(2, redirectedUrl);

    expect(mockedFetch).toHaveBeenCalledTimes(2);
  });

  it("validates every redirect destination", async () => {
    const privateUrl = "http://127.0.0.1/admin";

    mockedFetch.mockResolvedValueOnce(
      new UndiciResponse(null, {
        status: 302,
        headers: {
          location: privateUrl,
        },
      }),
    );

    mockedValidateUrl.mockImplementation(async (url) => {
      if (url === privateUrl) {
        throw new SourceFetchError("Blocked private IP.", "BLOCKED_URL");
      }

      return validDestination(url);
    });

    await expect(fetchSource(testUrl)).rejects.toMatchObject({
      code: "BLOCKED_URL",
    });

    expect(mockedFetch).toHaveBeenCalledOnce();
    expect(mockedValidateUrl).toHaveBeenCalledTimes(2);
  });

  it("rejects redirects without a Location header", async () => {
    mockedFetch.mockResolvedValue(new UndiciResponse(null, { status: 302 }));

    await expect(fetchSource(testUrl)).rejects.toMatchObject({
      code: "HTTP_ERROR",
    });
  });

  it("rejects invalid redirect destinations", async () => {
    mockedFetch.mockResolvedValue(
      new UndiciResponse(null, {
        status: 302,
        headers: { location: "http://[invalid" },
      }),
    );

    await expect(fetchSource(testUrl)).rejects.toMatchObject({
      code: "INVALID_URL",
    });
  });

  it("enforces the redirect limit", async () => {
    mockedFetch.mockResolvedValue(
      new UndiciResponse(null, {
        status: 302,
        headers: { location: "/redirect" },
      }),
    );

    await expect(
      fetchSource(testUrl, {
        maxRedirects: 0,
      }),
    ).rejects.toMatchObject({
      code: "REDIRECT_LIMIT",
    });
  });

  it("maps connection timeouts to TIMEOUT", async () => {
    mockedFetch.mockRejectedValue(
      Object.assign(new Error("Request timed out"), { name: "TimeoutError" }),
    );

    await expect(fetchSource(testUrl)).rejects.toMatchObject({
      code: "TIMEOUT",
    });
  });

  it("maps aborted requests to TIMEOUT", async () => {
    mockedFetch.mockRejectedValue(
      Object.assign(new Error("Request aborted"), { name: "AbortError" }),
    );

    await expect(fetchSource(testUrl)).rejects.toMatchObject({
      code: "TIMEOUT",
    });
  });

  it("maps network failures to FETCH_FAILED", async () => {
    mockedFetch.mockRejectedValue(new Error("Connection refused"));

    await expect(fetchSource(testUrl)).rejects.toMatchObject({
      code: "FETCH_FAILED",
    });
  });

  it("rejects invalid fetcher configuration", async () => {
    await expect(fetchSource(testUrl, { timeoutMs: 0 })).rejects.toThrow(
      "Invalid source fetcher configuration.",
    );

    await expect(
      fetchSource(testUrl, {
        maxResponseBytes: -1,
      }),
    ).rejects.toThrow("Invalid source fetcher configuration.");

    await expect(
      fetchSource(testUrl, {
        maxRedirects: 11,
      }),
    ).rejects.toThrow("Invalid source fetcher configuration.");
  });

  it("returns an empty string for an empty response body", async () => {
    mockedFetch.mockResolvedValue(
      new UndiciResponse(null, {
        status: 200,
        headers: { "content-type": "text/html" },
      }),
    );

    const result = await fetchSource(testUrl);

    expect(result.html).toBe("");
  });

  it("does not execute webpage JavaScript", async () => {
    const html =
      '<html><script>alert("hello")</script><body>Content</body></html>';

    mockedFetch.mockResolvedValue(createResponse(html));

    const result = await fetchSource(testUrl);

    expect(result.html).toBe(html);
  });
});
