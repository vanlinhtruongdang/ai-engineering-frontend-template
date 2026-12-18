import { describe, expect, it } from "vitest";
import {
  DEFAULT_APP_NAME,
  DEFAULT_APP_VERSION,
  getConfig,
  loadConfig,
  resetConfigCache,
} from "@/core/config";

describe("core/config", () => {
  it("loads defaults when runtime and env sources are empty", () => {
    const config = loadConfig({ runtime: {}, env: {} });
    expect(config).toEqual({
      appName: DEFAULT_APP_NAME,
      appVersion: DEFAULT_APP_VERSION,
      environment: "development",
      apiBaseUrl: "http://localhost:1114",
      apiPrefix: "/api/v1",
      requestIdHeader: "X-Request-ID",
      logLevel: "info",
    });
    expect(config.appVersion).toMatch(/^\d+\.\d+\.\d+$/);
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

  it("preserves explicit empty API_BASE_URL and single-slash relative paths for same-origin gateways", () => {
    const emptyRuntime = loadConfig({
      runtime: { API_BASE_URL: "" },
      env: { VITE_API_BASE_URL: "http://localhost:1114" },
    });
    expect(emptyRuntime.apiBaseUrl).toBe("");

    const relativePath = loadConfig({
      runtime: { API_BASE_URL: "/backend/" },
      env: {},
    });
    expect(relativePath.apiBaseUrl).toBe("/backend");
  });

  it("rejects malformed URLs, protocol-relative/backslash paths, query/fragment, and invalid ENVIRONMENT", () => {
    expect(() => loadConfig({ runtime: { API_BASE_URL: "ftp://bad" }, env: {} })).toThrow();
    expect(() => loadConfig({ runtime: { API_BASE_URL: "https://?" }, env: {} })).toThrow();
    expect(() =>
      loadConfig({ runtime: { API_BASE_URL: "https:api.example.com" }, env: {} }),
    ).toThrow();
    expect(() =>
      loadConfig({ runtime: { API_BASE_URL: "https:/api.example.com" }, env: {} }),
    ).toThrow();
    expect(() =>
      loadConfig({ runtime: { API_BASE_URL: "https://user@api.example.com" }, env: {} }),
    ).toThrow();
    expect(() =>
      loadConfig({ runtime: { API_BASE_URL: "https://u:p@api.example.com" }, env: {} }),
    ).toThrow();
    expect(() => loadConfig({ runtime: { API_BASE_URL: "//api.example.org" }, env: {} })).toThrow();
    expect(() => loadConfig({ runtime: { API_BASE_URL: "/\\other.invalid" }, env: {} })).toThrow();
    expect(() =>
      loadConfig({ runtime: { API_BASE_URL: "https://api.example.com/path?tenant=x" }, env: {} }),
    ).toThrow();
    expect(() =>
      loadConfig({ runtime: { API_BASE_URL: "https://api.example.com/path?" }, env: {} }),
    ).toThrow();
    expect(() =>
      loadConfig({ runtime: { API_BASE_URL: "https://api.example.com/path#frag" }, env: {} }),
    ).toThrow();
    expect(() => loadConfig({ runtime: { API_BASE_URL: "/backend#" }, env: {} })).toThrow();
    expect(() => loadConfig({ runtime: { API_PREFIX: "/\\evil.invalid" }, env: {} })).toThrow();
    expect(() => loadConfig({ runtime: { API_PREFIX: "/api?v=1" }, env: {} })).toThrow();
    expect(() => loadConfig({ runtime: { API_PREFIX: "/api?" }, env: {} })).toThrow();
    expect(() => loadConfig({ runtime: { API_PREFIX: "/api#" }, env: {} })).toThrow();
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
