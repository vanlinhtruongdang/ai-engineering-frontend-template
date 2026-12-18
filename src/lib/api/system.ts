import { z } from "zod";
import { getConfig } from "@/core/config";
import { apiRequest } from "@/lib/api/client";

/**
 * Matches FastAPI template app/schemas/health.py.
 */
export const HealthResponseSchema = z.object({
  status: z.string(),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

/**
 * Matches FastAPI template app/schemas/info.py.
 */
export const SystemInfoResponseSchema = z.object({
  status: z.string(),
  name: z.string(),
  version: z.string(),
  environment: z.string(),
});

export type SystemInfoResponse = z.infer<typeof SystemInfoResponseSchema>;

export function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const { apiPrefix } = getConfig();
  return apiRequest({
    path: `${apiPrefix}/health`,
    signal,
    schema: HealthResponseSchema,
  });
}

export function fetchSystemInfo(signal?: AbortSignal): Promise<SystemInfoResponse> {
  const { apiPrefix } = getConfig();
  return apiRequest({
    path: `${apiPrefix}/`,
    signal,
    schema: SystemInfoResponseSchema,
  });
}
