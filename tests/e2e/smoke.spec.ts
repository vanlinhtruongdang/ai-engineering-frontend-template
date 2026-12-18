import { expect, test } from "@playwright/test";

const useLiveStack = Boolean(process.env.E2E_BASE_URL);

test.describe("Frontend smoke", () => {
  test("renders system status when backend responds", async ({ page }) => {
    if (!useLiveStack) {
      await page.route("**/api/v1/health", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ status: "ok" }),
        });
      });

      await page.route("**/api/v1/", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            status: "ok",
            name: "FastAPI Template",
            version: "0.2.0",
            environment: "development",
          }),
        });
      });
    }

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "System Status" })).toBeVisible();
    await expect(
      page.getByText(/Baseline frontend-to-backend connection is healthy/),
    ).toBeVisible();

    if (!useLiveStack) {
      await expect(page.getByText("FastAPI Template", { exact: true })).toBeVisible();
      await expect(page.getByText("0.2.0", { exact: true })).toBeVisible();
    }
  });

  test("renders not found page on unknown route", async ({ page }) => {
    await page.goto("/missing-route");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});
