import { afterEach, describe, expect, it, vi } from "vitest";
import { resetConfigCache } from "@/core/config";
import { logger } from "@/core/logger";

const LEVELS = ["debug", "info", "warn", "error"] as const;

describe("core/logger", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ["debug", ["debug", "info", "warn", "error"]],
    ["warn", ["warn", "error"]],
    ["silent", []],
  ])("at LOG_LEVEL=%s writes only %j", (configured, expected) => {
    window.__APP_CONFIG__ = { LOG_LEVEL: configured };
    resetConfigCache();
    const spies = LEVELS.map((level) => vi.spyOn(console, level).mockImplementation(() => {}));

    logger.debug("message");
    logger.info("message");
    logger.warn("message");
    logger.error("message", { code: 1 });

    expect(LEVELS.filter((_, i) => spies[i]?.mock.calls.length)).toEqual(expected);
  });
});
