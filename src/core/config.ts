import { z } from "zod";

export const DEFAULT_APP_NAME = "Frontend Template";
export const DEFAULT_APP_VERSION = "0.1.0";

const EnvironmentSchema = z.enum(["development", "staging", "production"]);
const LogLevelSchema = z.enum(["debug", "info", "warn", "error", "silent"]);

const FIXED_ORIGIN = "https://origin.invalid";

function hasForbiddenPathChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return /[\\?#]/.test(value);
}

function isValidRelativePath(value: string): boolean {
  if (!/^\/(?!\/)/.test(value) || hasForbiddenPathChars(value)) {
    return false;
  }
  try {
    const parsed = new URL(value, FIXED_ORIGIN);
    return parsed.origin === FIXED_ORIGIN && parsed.search === "" && parsed.hash === "";
  } catch {
    return false;
  }
}

function isValidApiBaseUrl(value: string): boolean {
  if (value === "") {
    return true;
  }
  if (hasForbiddenPathChars(value)) {
    return false;
  }
  if (value.startsWith("/")) {
    return isValidRelativePath(value);
  }
  if (!/^https?:\/\//i.test(value)) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.username === "" &&
      parsed.password === "" &&
      parsed.search === "" &&
      parsed.hash === ""
    );
  } catch {
    return false;
  }
}

export const ApiBaseUrlSchema = z
  .string()
  .transform((value) => value.trim())
  .refine(
    isValidApiBaseUrl,
    "API_BASE_URL must be an http(s) URL without credentials/query/fragment, a safe relative path starting with '/', or empty.",
  )
  .transform((value) => (value === "/" ? "" : value.replace(/\/+$/, "")));

const AppConfigSchema = z.object({
  appName: z.string().min(1),
  appVersion: z.string().min(1),
  environment: EnvironmentSchema,
  apiBaseUrl: ApiBaseUrlSchema,
  apiPrefix: z
    .string()
    .refine(
      isValidRelativePath,
      "API_PREFIX must be a safe relative path starting with '/' without query or fragment.",
    )
    .transform((value) => (value === "/" ? "" : value.replace(/\/+$/, ""))),
  requestIdHeader: z.string().min(1),
  logLevel: LogLevelSchema,
});

export type AppConfig = z.infer<typeof AppConfigSchema>;

export interface RawConfigSource {
  runtime?: Record<string, string | undefined>;
  env?: Record<string, string | undefined>;
}

function pickValue(
  runtime: Record<string, string | undefined>,
  env: Record<string, string | undefined>,
  runtimeKey: string,
  envKey: string,
  fallback: string,
): string {
  const fromRuntime = runtime[runtimeKey]?.trim();
  if (fromRuntime !== undefined && fromRuntime !== "") {
    return fromRuntime;
  }
  const fromEnv = env[envKey]?.trim();
  if (fromEnv !== undefined && fromEnv !== "") {
    return fromEnv;
  }
  return fallback;
}

function pickApiBaseUrl(
  runtime: Record<string, string | undefined>,
  env: Record<string, string | undefined>,
  fallback: string,
): string {
  // Preserve an explicit empty string ("") for same-origin gateway deployments.
  if (Object.hasOwn(runtime, "API_BASE_URL") && runtime.API_BASE_URL !== undefined) {
    return runtime.API_BASE_URL.trim();
  }
  if (Object.hasOwn(env, "VITE_API_BASE_URL") && env.VITE_API_BASE_URL !== undefined) {
    return env.VITE_API_BASE_URL.trim();
  }
  return fallback;
}

export function loadConfig(source?: RawConfigSource): AppConfig {
  const runtime =
    source?.runtime ??
    (typeof window !== "undefined"
      ? ((window.__APP_CONFIG__ as Record<string, string | undefined> | undefined) ?? {})
      : {});
  const env = source?.env ?? (import.meta.env as unknown as Record<string, string | undefined>);

  return AppConfigSchema.parse({
    appName: pickValue(runtime, env, "APP_NAME", "VITE_APP_NAME", DEFAULT_APP_NAME),
    appVersion: pickValue(runtime, env, "APP_VERSION", "VITE_APP_VERSION", DEFAULT_APP_VERSION),
    environment: pickValue(runtime, env, "ENVIRONMENT", "VITE_ENVIRONMENT", "development"),
    apiBaseUrl: pickApiBaseUrl(runtime, env, "http://localhost:1114"),
    apiPrefix: pickValue(runtime, env, "API_PREFIX", "VITE_API_PREFIX", "/api/v1"),
    requestIdHeader: pickValue(
      runtime,
      env,
      "REQUEST_ID_HEADER",
      "VITE_REQUEST_ID_HEADER",
      "X-Request-ID",
    ),
    logLevel: pickValue(runtime, env, "LOG_LEVEL", "VITE_LOG_LEVEL", "info").toLowerCase(),
  });
}

let cachedConfig: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (cachedConfig === null) {
    cachedConfig = loadConfig();
  }
  return cachedConfig;
}

export function resetConfigCache(): void {
  cachedConfig = null;
}
