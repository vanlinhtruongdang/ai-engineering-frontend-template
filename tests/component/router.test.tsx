import { RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { AppProviders, createQueryClient } from "@/app/providers";
import { createAppRouter } from "@/app/router";

const server = setupServer(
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

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("app/router", () => {
  it("renders System Status on /", async () => {
    const testRouter = createAppRouter("/");
    render(
      <AppProviders queryClient={createQueryClient()}>
        <RouterProvider router={testRouter} />
      </AppProviders>,
    );

    expect(await screen.findByRole("heading", { name: "System Status" })).toBeInTheDocument();
  });

  it("renders Not Found page for unknown routes", async () => {
    const testRouter = createAppRouter("/does-not-exist");
    render(
      <AppProviders queryClient={createQueryClient()}>
        <RouterProvider router={testRouter} />
      </AppProviders>,
    );

    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });
});
