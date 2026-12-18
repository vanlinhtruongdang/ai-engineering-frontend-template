import { type AppConfig, getConfig } from "@/core/config";

type LogLevel = AppConfig["logLevel"];

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 99,
};

function shouldLog(target: Exclude<LogLevel, "silent">): boolean {
  const configured = getConfig().logLevel;
  return LEVEL_PRIORITY[target] >= LEVEL_PRIORITY[configured];
}

export const logger = {
  debug(message: string, context?: Record<string, unknown>): void {
    if (shouldLog("debug")) {
      console.debug(message, context ?? "");
    }
  },
  info(message: string, context?: Record<string, unknown>): void {
    if (shouldLog("info")) {
      console.info(message, context ?? "");
    }
  },
  warn(message: string, context?: Record<string, unknown>): void {
    if (shouldLog("warn")) {
      console.warn(message, context ?? "");
    }
  },
  error(message: string, context?: Record<string, unknown>): void {
    if (shouldLog("error")) {
      console.error(message, context ?? "");
    }
  },
};
