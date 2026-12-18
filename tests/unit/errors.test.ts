import { describe, expect, it } from "vitest";
import { ApiProblemError, parseApiError } from "@/core/errors";

describe("core/errors", () => {
  it("parses RFC 9457 application/problem+json responses", async () => {
    const response = new Response(
      JSON.stringify({
        type: "about:blank",
        title: "Not Found",
        status: 404,
        detail: "Document 42 does not exist.",
        request_id: "req-server-42",
      }),
      {
        status: 404,
        headers: { "content-type": "application/problem+json" },
      },
    );

    const err = await parseApiError(response, "req-client-fallback");
    expect(err).toBeInstanceOf(ApiProblemError);
    expect(err.status).toBe(404);
    expect(err.message).toBe("Document 42 does not exist.");
    expect(err.requestId).toBe("req-server-42");
  });

  it("falls back to X-Request-ID header and generic detail on plain-text errors", async () => {
    const response = new Response("Internal Server Error", {
      status: 500,
      statusText: "Internal Server Error",
      headers: {
        "content-type": "text/plain",
        "X-Request-ID": "req-header-500",
      },
    });

    const err = await parseApiError(response, "req-client");
    expect(err.status).toBe(500);
    expect(err.problem.title).toBe("Internal Server Error");
    expect(err.requestId).toBe("req-header-500");
  });

  it("handles malformed JSON payloads gracefully", async () => {
    const response = new Response("{broken", {
      status: 502,
      statusText: "Bad Gateway",
      headers: { "content-type": "application/problem+json" },
    });

    const err = await parseApiError(response, "req-client-502");
    expect(err.status).toBe(502);
    expect(err.requestId).toBe("req-client-502");
  });
});
