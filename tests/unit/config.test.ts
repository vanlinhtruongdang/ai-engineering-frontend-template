import { describe, expect, it } from "vitest";
import { getConfig, loadConfig, resetConfigCache } from "@/core/config";

describe("core/config", () => {
  it("loads defaults when runtime and env sources are empty", () => {
    const config = loadConfig({ runtime: {}, env: {} });
    expect(config).toEqual({
      appName: "Frontend Template",
      appVersion: "0.1.0",
      environment: "development",
      apiBaseUrl: "http://localhost:1114",
      apiPrefix: "/api/v1",
      requestIdHeader: "X-Request-ID",
      logLevel: "info",
    });
  });

  it("prefers runtime window config over build-time env values and strips trailing slashes", () => {
    const config = loadConfig({
      runtime: {
        APP_NAME: "Runtime App",
        ENVIRONMENT: "production",
        API_BASE_URL: "https://api.example.com///",
        API_PREFIX: "/api/v2/",
        LOG_LEVEL: "WARN",
      },
      env: {
        VITE_APP_NAME: "Build App",
        VITE_ENVIRONMENT: "staging",
        VITE_API_BASE_URL: "http://localhost:1114",
      },
    });

    expect(config.appName).toBe("Runtime App");
    expect(config.environment).toBe("production");
    expect(config.apiBaseUrl).toBe("https://api.example.com");
    expect(config.apiPrefix).toBe("/api/v2");
    expect(config.logLevel).toBe("warn");
  });

  it("rejects invalid API_BASE_URL and invalid ENVIRONMENT", () => {
    expect(() => loadConfig({ runtime: { API_BASE_URL: "ftp://bad" }, env: {} })).toThrow();
    expect(() => loadConfig({ runtime: { ENVIRONMENT: "qa" }, env: {} })).toThrow();
  });

  it("caches config until resetConfigCache is called", () => {
    window.__APP_CONFIG__ = { APP_NAME: "First" };
    expect(getConfig().appName).toBe("First");

    window.__APP_CONFIG__ = { APP_NAME: "Second" };
    expect(getConfig().appName).toBe("First");

    resetConfigCache();
    expect(getConfig().appName).toBe("Second");
  });
});
