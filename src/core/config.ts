import { z } from "zod";

const EnvironmentSchema = z.enum(["development", "staging", "production"]);
const LogLevelSchema = z.enum(["debug", "info", "warn", "error", "silent"]);

const AppConfigSchema = z.object({
  appName: z.string().min(1),
  appVersion: z.string().min(1),
  environment: EnvironmentSchema,
  apiBaseUrl: z
    .string()
    .refine(
      (value) => value === "" || value.startsWith("/") || /^https?:\/\/.+/.test(value),
      "API_BASE_URL must be an http(s) URL, a relative path starting with '/', or empty.",
    )
    .transform((value) => value.replace(/\/+$/, "")),
  apiPrefix: z
    .string()
    .startsWith("/")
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

export function loadConfig(source?: RawConfigSource): AppConfig {
  const runtime =
    source?.runtime ??
    (typeof window !== "undefined"
      ? ((window.__APP_CONFIG__ as Record<string, string | undefined> | undefined) ?? {})
      : {});
  const env = source?.env ?? (import.meta.env as unknown as Record<string, string | undefined>);

  return AppConfigSchema.parse({
    appName: pickValue(runtime, env, "APP_NAME", "VITE_APP_NAME", "Frontend Template"),
    appVersion: pickValue(runtime, env, "APP_VERSION", "VITE_APP_VERSION", "0.1.0"),
    environment: pickValue(runtime, env, "ENVIRONMENT", "VITE_ENVIRONMENT", "development"),
    apiBaseUrl: pickValue(
      runtime,
      env,
      "API_BASE_URL",
      "VITE_API_BASE_URL",
      "http://localhost:1114",
    ),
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
