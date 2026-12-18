import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { AppProviders, createQueryClient } from "@/app/providers";
import { SystemStatusPage } from "@/features/system-status/SystemStatusPage";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("SystemStatusPage", () => {
  it("renders backend health and metadata from FastAPI endpoints", async () => {
    server.use(
      http.get("http://localhost:1114/api/v1/health", () => HttpResponse.json({ status: "ok" })),
      http.get("http://localhost:1114/api/v1/", () =>
        HttpResponse.json({
          status: "ok",
          name: "FastAPI Template",
          version: "0.2.0",
          environment: "development",
        }),
      ),
    );

    render(
      <AppProviders queryClient={createQueryClient()}>
        <SystemStatusPage />
      </AppProviders>,
    );

    expect(await screen.findByText("FastAPI Template")).toBeInTheDocument();
    expect(screen.getByText("0.2.0")).toBeInTheDocument();
    expect(screen.getByText("ok")).toBeInTheDocument();
    expect(
      screen.getByText(/Baseline frontend-to-backend connection is healthy/),
    ).toBeInTheDocument();
  });

  it("displays RFC 9457 error details with request_id and hides healthy banner on failed refresh", async () => {
    let attempts = 0;
    server.use(
      http.get("http://localhost:1114/api/v1/health", () => HttpResponse.json({ status: "ok" })),
      http.get("http://localhost:1114/api/v1/", () => {
        attempts += 1;
        if (attempts === 1) {
          return HttpResponse.json({
            status: "ok",
            name: "Initial API",
            version: "1.0.0",
            environment: "staging",
          });
        }
        return HttpResponse.json(
          {
            type: "about:blank",
            title: "Service Unavailable",
            status: 503,
            detail: "Database dependency is not ready.",
            request_id: "req-err-503",
          },
          { status: 503, headers: { "content-type": "application/problem+json" } },
        );
      }),
    );

    const user = userEvent.setup();
    render(
      <AppProviders queryClient={createQueryClient()}>
        <SystemStatusPage />
      </AppProviders>,
    );

    expect(await screen.findByText("Initial API")).toBeInTheDocument();
    expect(
      screen.getByText(/Baseline frontend-to-backend connection is healthy/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /refresh/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Service Unavailable (503)");
    expect(alert).toHaveTextContent("Database dependency is not ready.");
    expect(alert).toHaveTextContent("request_id: req-err-503");
    await waitFor(() => {
      expect(
        screen.queryByText(/Baseline frontend-to-backend connection is healthy/),
      ).not.toBeInTheDocument();
    });
  });
});
