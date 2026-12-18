import type { z } from "zod";
import { getConfig } from "@/core/config";
import { ApiProblemError, parseApiError } from "@/core/errors";

export interface ApiRequestOptions<T> {
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
  schema: z.ZodType<T>;
  baseUrl?: string;
}

function generateRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function apiRequest<T>(options: ApiRequestOptions<T>): Promise<T> {
  const config = getConfig();
  const baseUrl = (options.baseUrl ?? config.apiBaseUrl).replace(/\/+$/, "");
  const normalizedPath = options.path.startsWith("/") ? options.path : `/${options.path}`;
  const url = `${baseUrl}${normalizedPath}`;

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json, application/problem+json");
  const existingRequestId = headers.get(config.requestIdHeader)?.trim();
  const effectiveRequestId = existingRequestId || generateRequestId();
  if (!existingRequestId) {
    headers.set(config.requestIdHeader, effectiveRequestId);
  }
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiProblemError(
      {
        type: "about:blank",
        title: "Network Error",
        status: 0,
        detail: error instanceof Error ? error.message : "Unable to reach the API server.",
        request_id: effectiveRequestId,
      },
      effectiveRequestId,
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, effectiveRequestId, config.requestIdHeader);
  }

  if (response.status === 204 || response.headers.get("content-length") === "0") {
    return options.schema.parse(undefined);
  }

  const data: unknown = await response.json();
  return options.schema.parse(data);
}
