import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { resetConfigCache } from "@/core/config";

afterEach(() => {
  cleanup();
  window.__APP_CONFIG__ = undefined;
  resetConfigCache();
});
