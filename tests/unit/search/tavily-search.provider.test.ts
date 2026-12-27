import { describe, expect, it, vi } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";
import { TavilySearchProvider } from "@/server/search/providers/tavily-search.provider";

function createProvider(fetchImpl: typeof fetch) {
  return new TavilySearchProvider({
    apiKey: "test-api-key",
    timeoutMs: 1000,
    fetchImpl,
  });
}

function createResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

const validPayload = {
  results: [
    {
      title: "Example Article",
      url: "https://example.com/article",
      content: "Example article content.",
      published_date: "2026-01-15T00:00:00Z",
    },
  ],
};

describe("TavilySearchProvider", () => {
  it("returns normalized search results", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(createResponse(validPayload));

    const provider = createProvider(fetchMock);

    const results = await provider.search({
      query: "example research",
      limit: 5,
    });

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      title: "Example Article",
      url: "https://example.com/article",
      snippet: "Example article content.",
      domain: "example.com",
      publishedAt: new Date("2026-01-15T00:00:00Z"),
    });
  });

  it("returns an empty array when Tavily finds no results", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(createResponse({ results: [] }));

    const results = await createProvider(fetchMock).search({
      query: "example research",
      limit: 5,
    });

    expect(results).toEqual([]);
  });

  it("sends the correct request to Tavily", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(createResponse({ results: [] }));

    await createProvider(fetchMock).search({
      query: "example research",
      limit: 7,
    });

    expect(fetchMock).toHaveBeenCalledOnce();

    const [url, init] = fetchMock.mock.calls[0]!;

    expect(url).toBe("https://api.tavily.com/search");
    expect(init?.method).toBe("POST");

    expect(init?.headers).toMatchObject({
      Authorization: "Bearer test-api-key",
      "Content-Type": "application/json",
    });

    expect(JSON.parse(init?.body as string)).toMatchObject({
      query: "example research",
      max_results: 7,
      search_depth: "basic",
      include_answer: false,
      include_raw_content: false,
    });
  });

  it("rejects missing API keys", async () => {
    const provider = new TavilySearchProvider({
      apiKey: "",
      timeoutMs: 1000,
      fetchImpl: vi.fn<typeof fetch>(),
    });

    await expect(
      provider.search({ query: "example research", limit: 5 }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.SEARCH_CONFIGURATION_ERROR,
    });
  });

  it.each([401, 403])("handles authentication errors (%i)", async (status) => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(createResponse({}, status));

    await expect(
      createProvider(fetchMock).search({
        query: "example research",
        limit: 5,
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.SEARCH_CONFIGURATION_ERROR,
    });
  });

  it("handles rate limiting", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(createResponse({}, 429));

    await expect(
      createProvider(fetchMock).search({
        query: "example research",
        limit: 5,
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.SEARCH_RATE_LIMIT_EXCEEDED,
    });
  });

  it.each([500, 502, 503])("handles server errors (%i)", async (status) => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(createResponse({}, status));

    await expect(
      createProvider(fetchMock).search({
        query: "example research",
        limit: 5,
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.SEARCH_PROVIDER_UNAVAILABLE,
    });
  });

  it("handles invalid JSON", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("invalid json", { status: 200 }));

    await expect(
      createProvider(fetchMock).search({
        query: "example research",
        limit: 5,
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.SEARCH_INVALID_RESPONSE,
    });
  });

  it("handles invalid response structures", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(createResponse({ results: [{ invalid: true }] }));

    await expect(
      createProvider(fetchMock).search({
        query: "example research",
        limit: 5,
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.SEARCH_INVALID_RESPONSE,
    });
  });

  it("rejects non-HTTP result URLs", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      createResponse({
        results: [
          {
            title: "Invalid URL",
            url: "javascript:alert(1)",
          },
        ],
      }),
    );

    await expect(
      createProvider(fetchMock).search({
        query: "example research",
        limit: 5,
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.SEARCH_INVALID_RESPONSE,
    });
  });

  it("handles request timeouts", async () => {
    const timeoutError = new Error("Timeout");
    timeoutError.name = "TimeoutError";

    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(timeoutError);

    await expect(
      createProvider(fetchMock).search({
        query: "example research",
        limit: 5,
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.SEARCH_TIMEOUT,
    });
  });

  it("handles network failures", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new TypeError("Network error"));

    await expect(
      createProvider(fetchMock).search({
        query: "example research",
        limit: 5,
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.SEARCH_PROVIDER_UNAVAILABLE,
    });
  });

  it("returns null for invalid publication dates", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      createResponse({
        results: [
          {
            title: "Example",
            url: "https://example.com/article",
            published_date: "not-a-date",
          },
        ],
      }),
    );

    const results = await createProvider(fetchMock).search({
      query: "example research",
      limit: 5,
    });

    expect(results[0]?.publishedAt).toBeNull();
  });

  it("preserves null snippets when content is absent", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      createResponse({
        results: [
          {
            title: "Example",
            url: "https://example.com/article",
          },
        ],
      }),
    );

    const results = await createProvider(fetchMock).search({
      query: "example research",
      limit: 5,
    });

    expect(results[0]?.snippet).toBeNull();
  });

  it("throws AppError instances for provider failures", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(createResponse({}, 429));

    try {
      await createProvider(fetchMock).search({
        query: "example research",
        limit: 5,
      });

      throw new Error("Expected provider to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
    }
  });
});
