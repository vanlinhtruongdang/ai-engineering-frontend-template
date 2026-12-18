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
  it("attaches X-Request-ID and validates /api/v1/health payload", async () => {
    let seenRequestId: string | null = null;
    server.use(
      http.get("http://localhost:1114/api/v1/health", ({ request }) => {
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

  it("handles 204, 205, and empty 200 responses cleanly", async () => {
    server.use(
      http.delete(
        "http://localhost:1114/api/v1/items/42",
        () => new HttpResponse(null, { status: 204 }),
      ),
      http.post(
        "http://localhost:1114/api/v1/reset",
        () => new HttpResponse(null, { status: 205 }),
      ),
      http.post("http://localhost:1114/api/v1/empty", () => new HttpResponse("", { status: 200 })),
    );

    expect(
      await apiRequest({
        path: "/api/v1/items/42",
        method: "DELETE",
        schema: z.undefined(),
      }),
    ).toBeUndefined();

    expect(
      await apiRequest({
        path: "/api/v1/reset",
        method: "POST",
        schema: z.undefined(),
      }),
    ).toBeUndefined();

    expect(
      await apiRequest({
        path: "/api/v1/empty",
        method: "POST",
        schema: z.undefined(),
      }),
    ).toBeUndefined();
  });

  it("rejects backslash, protocol-relative, and fragment request paths while allowing query strings", async () => {
    server.use(
      http.get("http://localhost:1114/api/v1/items", ({ request }) => {
        const url = new URL(request.url);
        return HttpResponse.json({ page: url.searchParams.get("page") });
      }),
    );

    const queried = await apiRequest({
      path: "/api/v1/items?page=2",
      schema: z.object({ page: z.string() }),
    });
    expect(queried).toEqual({ page: "2" });

    await expect(
      apiRequest({
        path: "/\\other.invalid/health",
        schema: z.object({ status: z.string() }),
      }),
    ).rejects.toThrow(/safe single-slash/);

    await expect(
      apiRequest({
        path: "//other.invalid/health",
        schema: z.object({ status: z.string() }),
      }),
    ).rejects.toThrow(/safe single-slash/);

    await expect(
      apiRequest({
        path: "/api/v1/items#section",
        schema: z.object({ status: z.string() }),
      }),
    ).rejects.toThrow(/without fragments/);

    await expect(
      apiRequest({
        baseUrl: "https://api.example.com/root#",
        path: "/api/v1/health",
        schema: z.object({ status: z.string() }),
      }),
    ).rejects.toSatisfy(
      (error: unknown) => error instanceof z.ZodError && /API_BASE_URL must be/.test(error.message),
    );

    await expect(
      apiRequest({
        baseUrl: "https://u:p@api.example.com",
        path: "/api/v1/health",
        schema: z.object({ status: z.string() }),
      }),
    ).rejects.toSatisfy(
      (error: unknown) => error instanceof z.ZodError && /API_BASE_URL must be/.test(error.message),
    );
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

  it("preserves caller-supplied request ID in error fallback", async () => {
    server.use(http.get("http://localhost:1114/api/v1/health", () => HttpResponse.error()));

    await expect(
      apiRequest({
        path: "/api/v1/health",
        headers: { "X-Request-ID": "caller-trace-99" },
        schema: z.object({ status: z.string() }),
      }),
    ).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ApiProblemError &&
        error.status === 0 &&
        error.requestId === "caller-trace-99",
    );
  });
});
