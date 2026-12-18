import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { ApiProblemError } from "@/core/errors";
import { apiRequest } from "@/lib/api/client";
import { fetchHealth, fetchSystemInfo } from "@/lib/api/system";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("lib/api/client", () => {
  it("attaches X-Request-ID and validates response payload", async () => {
    let seenRequestId: string | null = null;
    server.use(
      http.get("http://localhost:1114/health", ({ request }) => {
        seenRequestId = request.headers.get("X-Request-ID");
        return HttpResponse.json({ status: "ok" });
      }),
    );

    const data = await fetchHealth();
    expect(data).toEqual({ status: "ok" });
    expect(seenRequestId).toBeTruthy();
  });

  it("fetches metadata using configured API prefix", async () => {
    window.__APP_CONFIG__ = {
      API_BASE_URL: "http://localhost:1114",
      API_PREFIX: "/api/v1",
    };

    server.use(
      http.get("http://localhost:1114/api/v1/", () =>
        HttpResponse.json({
          status: "ok",
          name: "FastAPI Template",
          version: "0.2.0",
          environment: "development",
        }),
      ),
    );

    const info = await fetchSystemInfo();
    expect(info.name).toBe("FastAPI Template");
    expect(info.version).toBe("0.2.0");
  });

  it("throws ApiProblemError on RFC 9457 error responses", async () => {
    server.use(
      http.post("http://localhost:1114/api/v1/items", () =>
        HttpResponse.json(
          {
            type: "about:blank",
            title: "Unprocessable Content",
            status: 422,
            detail: "Validation failed",
            request_id: "req-422",
            errors: [{ type: "missing", loc: ["body", "name"], msg: "Field required" }],
          },
          { status: 422, headers: { "content-type": "application/problem+json" } },
        ),
      ),
    );

    await expect(
      apiRequest({
        path: "/api/v1/items",
        method: "POST",
        body: {},
        schema: z.object({ id: z.string() }),
      }),
    ).rejects.toSatisfy((error: unknown) => {
      return (
        error instanceof ApiProblemError &&
        error.status === 422 &&
        error.requestId === "req-422" &&
        Array.isArray(error.problem.errors)
      );
    });
  });

  it("wraps network errors in ApiProblemError with status 0", async () => {
    server.use(http.get("http://localhost:1114/health", () => HttpResponse.error()));

    await expect(fetchHealth()).rejects.toSatisfy(
      (error: unknown) => error instanceof ApiProblemError && error.status === 0,
    );
  });
});
